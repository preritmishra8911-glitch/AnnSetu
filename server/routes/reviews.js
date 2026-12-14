const router = require('express').Router();
const Review = require('../models/Review');
const Reservation = require('../models/Reservation');
const { protect, allow } = require('../middleware/auth');
const wrap = require('../utils/wrap');

// NGO rates the donor after a delivered reservation
router.post('/', protect, allow('ngo'), wrap(async (req, res) => {
  const { reservationId, rating, comment } = req.body;
  const r = await Reservation.findOne({ _id: reservationId, ngo: req.user._id, status: 'delivered' });
  if (!r) return res.status(400).json({ message: 'You can only review delivered food' });
  if (await Review.findOne({ reservation: r._id })) return res.status(409).json({ message: 'Already reviewed' });
  const review = await Review.create({ reservation: r._id, from: req.user._id, to: r.donor, rating: Number(rating), comment });
  res.status(201).json({ review });
}));

router.get('/user/:id', protect, wrap(async (req, res) => {
  const reviews = await Review.find({ to: req.params.id }).sort({ createdAt: -1 }).limit(20).populate('from', 'name').lean();
  const avg = reviews.length ? +(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : null;
  res.json({ reviews, average: avg });
}));

module.exports = router;
