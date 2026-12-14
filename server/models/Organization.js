const mongoose = require('mongoose');
const point = require('./_point');

const orgSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['restaurant', 'hotel', 'hostel', 'college', 'event', 'ngo'],
      required: true,
    },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    address: String,
    registrationNo: String,
    verified: { type: Boolean, default: false },
    location: point,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Organization', orgSchema);
