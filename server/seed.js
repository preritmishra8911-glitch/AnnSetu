// npm run seed  ->  fills the database with demo data (all passwords: password123)
require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const User = require('./models/User');
const Organization = require('./models/Organization');
const FoodListing = require('./models/FoodListing');

const pt = (lat, lng) => ({ type: 'Point', coordinates: [lng, lat] });
const hrs = (h) => new Date(Date.now() + h * 3600 * 1000);

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.deleteMany({}), Organization.deleteMany({}), FoodListing.deleteMany({})]);
  const password = await bcrypt.hash('password123', 10);

  const make = async (name, email, role, lat, lng, address, orgType) => {
    const u = await User.create({ name, email, role, password, phone: '98300' + Math.floor(10000 + Math.random() * 89999), address, location: pt(lat, lng) });
    if (orgType) {
      const o = await Organization.create({ name, type: orgType, owner: u._id, address, location: u.location, verified: true });
      u.organization = o._id;
      await u.save();
    }
    return u;
  };

  await make('Admin', 'admin@annsetu.com', 'admin', 22.5726, 88.3639, 'Kolkata');
  const d1 = await make('Bhojohori Kitchen', 'donor1@annsetu.com', 'donor', 22.5867, 88.4171, 'Sector V, Salt Lake', 'restaurant');
  const d2 = await make('Hostel 4 Mess, Jadavpur Univ.', 'donor2@annsetu.com', 'donor', 22.4989, 88.3718, 'Raja S.C. Mallick Rd, Jadavpur', 'hostel');
  const d3 = await make('Grand Orchid Banquets', 'donor3@annsetu.com', 'donor', 22.5448, 88.3426, 'Park Street', 'event');
  await make('Roti Bank Kolkata', 'ngo1@annsetu.com', 'ngo', 22.5726, 88.3832, 'Entally, Kolkata', 'ngo');
  await make('Asha Shelter Home', 'ngo2@annsetu.com', 'ngo', 22.5195, 88.3543, 'Tollygunge, Kolkata', 'ngo');
  await make('Riya Das', 'vol1@annsetu.com', 'volunteer', 22.5600, 88.3700, 'Kolkata');
  await make('Arjun Sen', 'vol2@annsetu.com', 'volunteer', 22.5100, 88.3600, 'Kolkata');

  const base = { pickupAddress: '', status: 'available' };
  await FoodListing.create([
    { ...base, donor: d1._id, org: d1.organization, title: 'Veg biryani & raita', description: 'Cooked at 7 PM, packed in foil trays', foodType: 'veg', category: 'cooked', totalQuantity: 60, availableQuantity: 60, expiresAt: hrs(4), location: d1.location, pickupAddress: d1.address },
    { ...base, donor: d2._id, org: d2.organization, title: 'Dal, rice and aloo posto', description: 'Mess dinner leftovers, still hot', foodType: 'veg', category: 'cooked', totalQuantity: 45, availableQuantity: 45, expiresAt: hrs(2.5), location: d2.location, pickupAddress: d2.address },
    { ...base, donor: d3._id, org: d3.organization, title: 'Wedding buffet - chicken curry & naan', description: 'Reception ended early', foodType: 'nonveg', category: 'cooked', totalQuantity: 120, availableQuantity: 120, expiresAt: hrs(1.5), location: d3.location, pickupAddress: d3.address },
    { ...base, donor: d1._id, org: d1.organization, title: 'Bread loaves and buns', foodType: 'veg', category: 'bakery', totalQuantity: 30, availableQuantity: 30, expiresAt: hrs(10), location: d1.location, pickupAddress: d1.address },
  ]);
  console.log('Seeded. Logins: admin@annsetu.com, donor1@annsetu.com, ngo1@annsetu.com, vol1@annsetu.com (password123)');
  process.exit(0);
})();
