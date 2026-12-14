// GeoJSON point used by Users, Organizations, Listings. Defaults to Kolkata.
module.exports = {
  type: { type: String, enum: ['Point'], default: 'Point' },
  coordinates: { type: [Number], default: [88.3639, 22.5726] }, // [lng, lat]
};
