const User = require('../models/User');

const R = 6371; // km
const rad = (d) => (d * Math.PI) / 180;

// distance between two [lng, lat] pairs
exports.haversine = ([lng1, lat1], [lng2, lat2]) => {
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return +(2 * R * Math.asin(Math.sqrt(a))).toFixed(2);
};

// all active users of a role within `km` of a [lng, lat] point
exports.usersNear = (role, coords, km) =>
  User.find({
    role,
    isActive: true,
    location: { $geoWithin: { $centerSphere: [coords, km / 6378.1] } },
  }).select('_id name');
