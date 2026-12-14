const router = require('express').Router();
const User = require('../models/User');
const Organization = require('../models/Organization');
const FoodListing = require('../models/FoodListing');
const Delivery = require('../models/Delivery');
const ActivityLog = require('../models/ActivityLog');
const { protect, allow } = require('../middleware/auth');
const wrap = require('../utils/wrap');
const log = require('../utils/logger');

router.use(protect, allow('admin'));

router.get('/stats', wrap(async (req, res) => {
  const [users, listings, deliveries, pendingOrgs] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    FoodListing.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Delivery.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Organization.countDocuments({ verified: false }),
  ]);
  const toObj = (arr) => Object.fromEntries(arr.map((x) => [x._id, x.count]));
  res.json({ users: toObj(users), listings: toObj(listings), deliveries: toObj(deliveries), pendingOrgs });
}));

router.get('/users', wrap(async (req, res) => {
  const users = await User.find({ role: { $ne: 'admin' } }).select('-password').sort({ createdAt: -1 }).limit(200)
    .populate('organization', 'name type verified');
  res.json({ users });
}));

router.patch('/users/:id/toggle', wrap(async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u || u.role === 'admin') return res.status(404).json({ message: 'User not found' });
  u.isActive = !u.isActive;
  await u.save();
  log(req.user._id, u.isActive ? 'user_activated' : 'user_deactivated', { user: u._id });
  res.json({ isActive: u.isActive });
}));

router.get('/organizations', wrap(async (req, res) => {
  const orgs = await Organization.find().sort({ verified: 1, createdAt: -1 }).limit(200).populate('owner', 'name email phone');
  res.json({ organizations: orgs });
}));

router.patch('/organizations/:id/verify', wrap(async (req, res) => {
  const org = await Organization.findByIdAndUpdate(req.params.id, { verified: true }, { new: true });
  if (!org) return res.status(404).json({ message: 'Organization not found' });
  log(req.user._id, 'org_verified', { org: org._id });
  res.json({ organization: org });
}));

router.get('/logs', wrap(async (req, res) => {
  const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(60).populate('user', 'name role');
  res.json({ logs });
}));

module.exports = router;
