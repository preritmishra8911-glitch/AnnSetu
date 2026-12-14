const router = require('express').Router();
const multer = require('multer');
const FoodListing = require('../models/FoodListing');
const Reservation = require('../models/Reservation');
const Delivery = require('../models/Delivery');
const { protect, allow } = require('../middleware/auth');
const { usersNear } = require('../utils/geo');
const { notify, notifyMany, broadcast } = require('../utils/notify');
const { uploadImage } = require('../utils/upload');
const wrap = require('../utils/wrap');
const log = require('../utils/logger');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
const LIVE = ['available', 'partially_reserved'];

// ---- create a listing (donor) + smart matching: ping NGOs within 10 km
router.post('/', protect, allow('donor'), upload.single('image'), wrap(async (req, res) => {
  const { title, description, foodType, category, quantity, hours, address, lat, lng } = req.body;
  const qty = Number(quantity);
  const h = Number(hours);
  if (!title || !(qty > 0) || !(h > 0))
    return res.status(400).json({ message: 'Title, portions and "safe for how many hours" are required' });

  const coords = [Number(lng) || req.user.location.coordinates[0], Number(lat) || req.user.location.coordinates[1]];
  const listing = await FoodListing.create({
    donor: req.user._id,
    org: req.user.organization,
    title, description, foodType, category,
    totalQuantity: qty,
    availableQuantity: qty,
    expiresAt: new Date(Date.now() + h * 3600 * 1000),
    pickupAddress: address || req.user.address,
    location: { type: 'Point', coordinates: coords },
    imageUrl: req.file ? await uploadImage(req.file.buffer) : null,
  });

  const ngos = await usersNear('ngo', coords, 10);
  await notifyMany(ngos, 'new_food', `New food nearby: ${title} (${qty} portions)`, '/browse');
  broadcast('listing:new', { id: listing._id });
  log(req.user._id, 'listing_created', { id: listing._id, qty });
  res.status(201).json({ listing, notifiedNgos: ngos.length });
}));

// ---- browse listings. With lat/lng it returns a smart-match order:
// closer food first, but food that is about to expire gets a boost.
router.get('/', protect, wrap(async (req, res) => {
  const { lat, lng, radius = 15, foodType, q } = req.query;
  const now = new Date();
  const match = { status: { $in: LIVE }, expiresAt: { $gt: now }, availableQuantity: { $gt: 0 } };
  if (foodType) match.foodType = foodType;
  if (q) match.title = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };

  let results;
  if (lat && lng) {
    results = await FoodListing.aggregate([{
      $geoNear: {
        near: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
        distanceField: 'distanceMeters',
        maxDistance: Number(radius) * 1000,
        spherical: true,
        query: match,
      },
    }]);
  } else {
    results = await FoodListing.find(match).sort({ expiresAt: 1 }).lean();
  }

  results = results.map((l) => {
    const distanceKm = l.distanceMeters != null ? +(l.distanceMeters / 1000).toFixed(1) : null;
    const hoursLeft = (new Date(l.expiresAt) - now) / 36e5;
    const urgencyBoost = Math.max(0, 6 - hoursLeft) * 1.5; // km-equivalent
    return { ...l, distanceKm, matchScore: distanceKm != null ? +(distanceKm - urgencyBoost).toFixed(1) : null };
  });
  if (lat && lng) results.sort((a, b) => a.matchScore - b.matchScore);

  await FoodListing.populate(results, { path: 'org', select: 'name type verified' });
  res.json({ listings: results });
}));

// ---- donor's own listings
router.get('/mine', protect, allow('donor'), wrap(async (req, res) => {
  const listings = await FoodListing.find({ donor: req.user._id }).sort({ createdAt: -1 }).limit(50).lean();
  const reservations = await Reservation.find({ listing: { $in: listings.map((l) => l._id) } })
    .populate('ngo', 'name phone').lean();
  const byListing = {};
  reservations.forEach((r) => (byListing[r.listing] = [...(byListing[r.listing] || []), r]));
  res.json({ listings: listings.map((l) => ({ ...l, reservations: byListing[l._id] || [] })) });
}));

router.get('/:id', protect, wrap(async (req, res) => {
  const listing = await FoodListing.findById(req.params.id).populate('org', 'name type verified');
  if (!listing) return res.status(404).json({ message: 'Listing not found' });
  res.json({ listing });
}));

// ---- donor cancels a listing; active reservations are cancelled and NGOs told
router.delete('/:id', protect, allow('donor'), wrap(async (req, res) => {
  const listing = await FoodListing.findOne({ _id: req.params.id, donor: req.user._id });
  if (!listing) return res.status(404).json({ message: 'Listing not found' });
  if (['completed', 'expired', 'cancelled'].includes(listing.status))
    return res.status(400).json({ message: 'This listing is already closed' });

  const picked = await Delivery.countDocuments({ listing: listing._id, status: 'picked_up' });
  if (picked) return res.status(400).json({ message: 'A volunteer already picked this food up' });

  const active = await Reservation.find({ listing: listing._id, status: 'reserved' });
  for (const r of active) {
    r.status = 'cancelled';
    await r.save();
    await notify(r.ngo, 'info', `"${listing.title}" was cancelled by the donor`, '/reservations');
  }
  await Delivery.updateMany({ listing: listing._id, status: { $in: ['open', 'assigned'] } }, { status: 'cancelled' });
  listing.status = 'cancelled';
  await listing.save();
  broadcast('listing:update', listing);
  log(req.user._id, 'listing_cancelled', { id: listing._id });
  res.json({ listing });
}));

module.exports = router;
