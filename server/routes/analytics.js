const router = require('express').Router();
const mongoose = require('mongoose');
const FoodListing = require('../models/FoodListing');
const Reservation = require('../models/Reservation');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const wrap = require('../utils/wrap');

const sum = (arr, key = 'total') => (arr[0] ? arr[0][key] : 0);
const DAY = 86400000;

async function totals(donorId) {
  const lf = donorId ? { donor: donorId } : {};
  const rf = donorId ? { donor: donorId } : {};
  const [listed, delivered, expiredLeft, expiredReserved, meals] = await Promise.all([
    FoodListing.aggregate([{ $match: lf }, { $group: { _id: null, total: { $sum: '$totalQuantity' }, count: { $sum: 1 } } }]),
    Reservation.aggregate([{ $match: { ...rf, status: 'delivered' } }, { $group: { _id: null, total: { $sum: '$quantity' } } }]),
    FoodListing.aggregate([{ $match: { ...lf, status: 'expired' } }, { $group: { _id: null, total: { $sum: '$availableQuantity' } } }]),
    Reservation.aggregate([{ $match: { ...rf, status: 'expired' } }, { $group: { _id: null, total: { $sum: '$quantity' } } }]),
    Reservation.countDocuments({ ...rf, status: 'delivered' }),
  ]);
  const portionsDelivered = sum(delivered);
  const portionsWasted = sum(expiredLeft) + sum(expiredReserved);
  const handled = portionsDelivered + portionsWasted;
  return {
    listings: listed[0] ? listed[0].count : 0,
    portionsListed: sum(listed),
    portionsDelivered,
    portionsWasted,
    deliveriesDone: meals,
    savedPercent: handled ? Math.round((portionsDelivered / handled) * 100) : 0,
  };
}

// public numbers for the landing page
router.get('/public', wrap(async (req, res) => {
  const t = await totals();
  const [ngos, volunteers] = await Promise.all([User.countDocuments({ role: 'ngo' }), User.countDocuments({ role: 'volunteer' })]);
  res.json({ ...t, ngos, volunteers });
}));

router.get('/summary', protect, wrap(async (req, res) => {
  res.json(await totals(req.user.role === 'donor' ? req.user._id : null));
}));

// portions listed vs delivered per day
router.get('/trend', protect, wrap(async (req, res) => {
  const days = Math.min(Number(req.query.days) || 14, 60);
  const since = new Date(Date.now() - days * DAY);
  const donorId = req.user.role === 'donor' ? req.user._id : null;
  const f = donorId ? { donor: donorId } : {};
  const [listed, delivered] = await Promise.all([
    FoodListing.aggregate([
      { $match: { ...f, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, v: { $sum: '$totalQuantity' } } },
    ]),
    Reservation.aggregate([
      { $match: { ...f, status: 'delivered', updatedAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$updatedAt' } }, v: { $sum: '$quantity' } } },
    ]),
  ]);
  const L = Object.fromEntries(listed.map((x) => [x._id, x.v]));
  const D = Object.fromEntries(delivered.map((x) => [x._id, x.v]));
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const key = new Date(Date.now() - i * DAY).toISOString().slice(0, 10);
    out.push({ date: key.slice(5), listed: L[key] || 0, delivered: D[key] || 0 });
  }
  res.json({ trend: out });
}));

// Demand prediction: weighted average of the same weekday over the last 8 weeks
// (recent weeks count more). It's simple, explainable, and works with little data.
router.get('/prediction', protect, wrap(async (req, res) => {
  const WEEKS = 8;
  const since = new Date(Date.now() - WEEKS * 7 * DAY);
  const f = req.user.role === 'donor' ? { donor: req.user._id } : {};
  const rows = await FoodListing.find({ ...f, createdAt: { $gte: since } }).select('createdAt totalQuantity').lean();

  // grid[weekday][weeksAgo] = portions
  const grid = Array.from({ length: 7 }, () => Array(WEEKS).fill(0));
  rows.forEach((r) => {
    const weeksAgo = Math.min(WEEKS - 1, Math.floor((Date.now() - new Date(r.createdAt)) / (7 * DAY)));
    grid[new Date(r.createdAt).getDay()][weeksAgo] += r.totalQuantity;
  });

  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const forecast = [];
  for (let i = 1; i <= 7; i++) {
    const date = new Date(Date.now() + i * DAY);
    const cells = grid[date.getDay()];
    let num = 0, den = 0;
    cells.forEach((v, weeksAgo) => { const w = WEEKS - weeksAgo; num += v * w; den += w; });
    forecast.push({ day: names[date.getDay()], date: date.toISOString().slice(5, 10), predicted: Math.round(num / den) });
  }
  const busiest = [...forecast].sort((a, b) => b.predicted - a.predicted)[0];
  res.json({ forecast, basedOnListings: rows.length, busiest: busiest && busiest.predicted > 0 ? busiest.day : null });
}));

module.exports = router;
