const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Organization = require('../models/Organization');
const { protect } = require('../middleware/auth');
const wrap = require('../utils/wrap');
const log = require('../utils/logger');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const fresh = (id) => User.findById(id).select('-password').populate('organization', 'name type verified');
const toPoint = (lat, lng) => ({ type: 'Point', coordinates: [Number(lng) || 88.3639, Number(lat) || 22.5726] });

router.post('/register', wrap(async (req, res) => {
  const { name, email, password, role, phone, address, lat, lng, orgName, orgType } = req.body;
  if (!name || !email || !password || !role)
    return res.status(400).json({ message: 'Name, email, password and role are required' });
  if (!['donor', 'ngo', 'volunteer'].includes(role))
    return res.status(400).json({ message: 'Pick donor, NGO or volunteer' });
  if (password.length < 6) return res.status(400).json({ message: 'Password needs at least 6 characters' });
  if (await User.findOne({ email: email.toLowerCase() }))
    return res.status(409).json({ message: 'This email is already registered' });

  const location = toPoint(lat, lng);
  const user = await User.create({
    name, email, phone, address, role, location,
    password: await bcrypt.hash(password, 10),
  });

  if (role === 'donor' || role === 'ngo') {
    const org = await Organization.create({
      name: orgName || name,
      type: role === 'ngo' ? 'ngo' : orgType || 'restaurant',
      owner: user._id, address, location,
    });
    user.organization = org._id;
    await user.save();
  }
  log(user._id, 'register', { role });
  res.status(201).json({ token: sign(user._id), user: await fresh(user._id) });
}));

router.post('/login', wrap(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: (email || '').toLowerCase() });
  if (!user || !(await bcrypt.compare(password || '', user.password)))
    return res.status(401).json({ message: 'Wrong email or password' });
  if (!user.isActive) return res.status(403).json({ message: 'This account has been deactivated' });
  log(user._id, 'login');
  res.json({ token: sign(user._id), user: await fresh(user._id) });
}));

router.get('/me', protect, wrap(async (req, res) => res.json({ user: await fresh(req.user._id) })));

router.put('/me', protect, wrap(async (req, res) => {
  const { name, phone, address, lat, lng } = req.body;
  const u = req.user;
  if (name) u.name = name;
  if (phone !== undefined) u.phone = phone;
  if (address !== undefined) u.address = address;
  if (lat && lng) u.location = toPoint(lat, lng);
  await u.save();
  if (u.organization && lat && lng)
    await Organization.findByIdAndUpdate(u.organization, { location: u.location, address: u.address });
  res.json({ user: await fresh(u._id) });
}));

module.exports = router;
