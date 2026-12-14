const mongoose = require('mongoose');
const point = require('./_point');

const listingSchema = new mongoose.Schema(
  {
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    org: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization' },
    title: { type: String, required: true, trim: true },
    description: String,
    foodType: { type: String, enum: ['veg', 'nonveg'], default: 'veg' },
    category: {
      type: String,
      enum: ['cooked', 'bakery', 'packed', 'fruits-veg', 'sweets'],
      default: 'cooked',
    },
    totalQuantity: { type: Number, required: true, min: 1 }, // portions
    availableQuantity: { type: Number, required: true, min: 0 },
    imageUrl: String,
    expiresAt: { type: Date, required: true },
    pickupAddress: String,
    location: point,
    status: {
      type: String,
      enum: ['available', 'partially_reserved', 'reserved', 'completed', 'expired', 'cancelled'],
      default: 'available',
    },
    expiryAlerted: { type: Boolean, default: false },
  },
  { timestamps: true }
);
listingSchema.index({ location: '2dsphere' });
listingSchema.index({ status: 1, expiresAt: 1 });

module.exports = mongoose.model('FoodListing', listingSchema);
