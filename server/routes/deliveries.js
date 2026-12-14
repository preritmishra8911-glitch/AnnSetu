const router = require('express').Router();
const Delivery = require('../models/Delivery');
const Reservation = require('../models/Reservation');
const FoodListing = require('../models/FoodListing');
const { protect, allow } = require('../middleware/auth');
const { haversine } = require('../utils/geo');
const { notify } = require('../utils/notify');
const wrap = require('../utils/wrap');
const log = require('../utils/logger');

const populate = (q) =>
  q.populate('listing', 'title pickupAddress expiresAt foodType')
    .populate('reservation', 'quantity')
    .populate('ngo', 'name phone address')
    .populate('donor', 'name phone');

// ---- volunteers: pickups nobody has taken yet
router.get('/open', protect, allow('volunteer'), wrap(async (req, res) => {
  const { lat, lng } = req.query;
  const list = await populate(Delivery.find({ status: 'open' }).sort({ createdAt: -1 }).limit(50)).lean();
  const now = new Date();
  const out = list
    .filter((d) => d.listing && new Date(d.listing.expiresAt) > now)
    .map((d) => ({
      ...d,
      fromYouKm: lat && lng ? haversine([Number(lng), Number(lat)], d.pickup.location.coordinates) : null,
    }));
  res.json({ deliveries: out });
}));

// ---- volunteer's own jobs (no OTPs in here, they must ask for them)
router.get('/mine', protect, allow('volunteer'), wrap(async (req, res) => {
  const deliveries = await populate(Delivery.find({ volunteer: req.user._id }).sort({ updatedAt: -1 }).limit(50)).lean();
  res.json({ deliveries });
}));

// ---- donor sees pickup OTPs for their food
router.get('/donor', protect, allow('donor'), wrap(async (req, res) => {
  const deliveries = await populate(
    Delivery.find({ donor: req.user._id, status: { $in: ['open', 'assigned', 'picked_up'] } }).select('+pickupOtp')
  ).populate('volunteer', 'name phone').lean();
  res.json({ deliveries });
}));

router.post('/:id/accept', protect, allow('volunteer'), wrap(async (req, res) => {
  // atomic so two volunteers can't both grab the same pickup
  const d = await Delivery.findOneAndUpdate(
    { _id: req.params.id, status: 'open' },
    { status: 'assigned', volunteer: req.user._id, assignedAt: new Date() },
    { new: true }
  ).populate('listing', 'title');
  if (!d) return res.status(409).json({ message: 'Someone else already took this pickup' });
  await notify(d.donor, 'pickup', `${req.user.name} will pick up "${d.listing.title}". Share your pickup code with them.`, '/donor');
  await notify(d.ngo, 'pickup', `${req.user.name} is bringing "${d.listing.title}" to you.`, '/reservations');
  log(req.user._id, 'delivery_accepted', { id: d._id });
  res.json({ delivery: d });
}));

router.post('/:id/verify-pickup', protect, allow('volunteer'), wrap(async (req, res) => {
  const d = await Delivery.findOne({ _id: req.params.id, volunteer: req.user._id, status: 'assigned' }).select('+pickupOtp');
  if (!d) return res.status(404).json({ message: 'Delivery not found or not ready for pickup' });
  if (String(req.body.otp) !== d.pickupOtp) return res.status(400).json({ message: 'That code is wrong. Ask the donor again.' });

  const listing = await FoodListing.findById(d.listing);
  if (listing.expiresAt < new Date()) return res.status(400).json({ message: 'This food has expired - do not pick it up' });

  d.status = 'picked_up';
  d.pickedAt = new Date();
  await d.save();
  await Reservation.findByIdAndUpdate(d.reservation, { status: 'picked_up' });
  await notify(d.ngo, 'pickup', `Your food "${listing.title}" has been picked up and is on its way.`, '/reservations');
  res.json({ message: 'Pickup verified' });
}));

router.post('/:id/verify-delivery', protect, allow('volunteer'), wrap(async (req, res) => {
  const d = await Delivery.findOne({ _id: req.params.id, volunteer: req.user._id, status: 'picked_up' }).select('+deliveryOtp');
  if (!d) return res.status(404).json({ message: 'Delivery not found or not picked up yet' });
  if (String(req.body.otp) !== d.deliveryOtp) return res.status(400).json({ message: 'That code is wrong. Ask the NGO again.' });

  d.status = 'delivered';
  d.deliveredAt = new Date();
  await d.save();
  await Reservation.findByIdAndUpdate(d.reservation, { status: 'delivered' });

  const listing = await FoodListing.findById(d.listing);
  const stillActive = await Reservation.countDocuments({ listing: listing._id, status: { $in: ['reserved', 'picked_up'] } });
  if (listing.availableQuantity === 0 && !stillActive) {
    listing.status = 'completed';
    await listing.save();
  }
  await notify(d.donor, 'delivered', `Your food "${listing.title}" reached the NGO. Thank you!`, '/donor');
  await notify(d.ngo, 'delivered', `Delivery of "${listing.title}" is complete.`, '/reservations');
  log(req.user._id, 'delivery_completed', { id: d._id });
  res.json({ message: 'Delivered. Well done!' });
}));

// ---- NGO uses reservations/mine to read its delivery OTP, nothing else needed here
module.exports = router;
