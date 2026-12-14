const router = require('express').Router();
const FoodListing = require('../models/FoodListing');
const Reservation = require('../models/Reservation');
const Delivery = require('../models/Delivery');
const { protect, allow } = require('../middleware/auth');
const { haversine, usersNear } = require('../utils/geo');
const { notify, notifyMany, broadcast } = require('../utils/notify');
const genOtp = require('../utils/otp');
const wrap = require('../utils/wrap');
const log = require('../utils/logger');

// ---- NGO reserves some (or all) portions of a listing
router.post('/', protect, allow('ngo'), wrap(async (req, res) => {
  const { listingId, quantity } = req.body;
  const qty = Number(quantity);
  if (!listingId || !(qty > 0) || !Number.isInteger(qty))
    return res.status(400).json({ message: 'Enter a whole number of portions' });

  // atomic: only succeeds if enough portions are still left, so two NGOs can't oversell a listing
  const listing = await FoodListing.findOneAndUpdate(
    { _id: listingId, status: { $in: ['available', 'partially_reserved'] }, expiresAt: { $gt: new Date() }, availableQuantity: { $gte: qty } },
    { $inc: { availableQuantity: -qty } },
    { new: true }
  );
  if (!listing)
    return res.status(409).json({ message: 'Not enough portions left, or the listing has expired' });
  listing.status = listing.availableQuantity === 0 ? 'reserved' : 'partially_reserved';
  await listing.save();

  const reservation = await Reservation.create({ listing: listing._id, ngo: req.user._id, donor: listing.donor, quantity: qty });
  const distanceKm = haversine(listing.location.coordinates, req.user.location.coordinates);
  const delivery = await Delivery.create({
    reservation: reservation._id,
    listing: listing._id,
    donor: listing.donor,
    ngo: req.user._id,
    pickup: { address: listing.pickupAddress, location: listing.location },
    drop: { address: req.user.address, location: req.user.location },
    distanceKm,
    pickupOtp: genOtp(),
    deliveryOtp: genOtp(),
  });

  await notify(listing.donor, 'reserved', `${req.user.name} reserved ${qty} portions of "${listing.title}"`, '/donor');
  const volunteers = await usersNear('volunteer', listing.location.coordinates, 15);
  await notifyMany(volunteers, 'pickup', `Pickup needed: ${listing.title} (${distanceKm} km run)`, '/deliveries');
  broadcast('listing:update', listing);
  log(req.user._id, 'reserved', { listing: listing._id, qty });
  res.status(201).json({ reservation, deliveryId: delivery._id });
}));

// ---- NGO's reservations with delivery status + delivery OTP
router.get('/mine', protect, allow('ngo'), wrap(async (req, res) => {
  const reservations = await Reservation.find({ ngo: req.user._id })
    .sort({ createdAt: -1 }).limit(50)
    .populate('listing', 'title pickupAddress expiresAt imageUrl foodType').populate('donor', 'name phone').lean();
  const deliveries = await Delivery.find({ reservation: { $in: reservations.map((r) => r._id) } })
    .select('+deliveryOtp').populate('volunteer', 'name phone').lean();
  const map = {};
  deliveries.forEach((d) => (map[d.reservation] = d));
  res.json({ reservations: reservations.map((r) => ({ ...r, delivery: map[r._id] || null })) });
}));

router.patch('/:id/cancel', protect, allow('ngo'), wrap(async (req, res) => {
  const r = await Reservation.findOne({ _id: req.params.id, ngo: req.user._id });
  if (!r) return res.status(404).json({ message: 'Reservation not found' });
  if (r.status !== 'reserved') return res.status(400).json({ message: 'Too late to cancel - food is already on the way' });

  r.status = 'cancelled';
  await r.save();
  await Delivery.updateMany({ reservation: r._id }, { status: 'cancelled' });

  // give the portions back
  const listing = await FoodListing.findByIdAndUpdate(r.listing, { $inc: { availableQuantity: r.quantity } }, { new: true });
  if (listing && ['available', 'partially_reserved', 'reserved'].includes(listing.status) && listing.expiresAt > new Date()) {
    listing.status = listing.availableQuantity === listing.totalQuantity ? 'available' : 'partially_reserved';
    await listing.save();
    broadcast('listing:update', listing);
  }
  await notify(r.donor, 'info', `${req.user.name} cancelled a reservation of ${r.quantity} portions`, '/donor');
  res.json({ reservation: r });
}));

module.exports = router;
