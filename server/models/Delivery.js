const mongoose = require('mongoose');
const point = require('./_point');

const place = { address: String, location: point };

const deliverySchema = new mongoose.Schema(
  {
    reservation: { type: mongoose.Schema.Types.ObjectId, ref: 'Reservation', required: true },
    listing: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodListing', required: true },
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    ngo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    volunteer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: {
      type: String,
      enum: ['open', 'assigned', 'picked_up', 'delivered', 'cancelled'],
      default: 'open',
    },
    pickup: place,
    drop: place,
    distanceKm: Number,
    // pickupOtp is shown to the donor, deliveryOtp to the NGO. The volunteer has to ask for them.
    pickupOtp: { type: String, select: false },
    deliveryOtp: { type: String, select: false },
    assignedAt: Date,
    pickedAt: Date,
    deliveredAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Delivery', deliverySchema);
