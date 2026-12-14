const mongoose = require('mongoose');
const point = require('./_point');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['donor', 'ngo', 'volunteer', 'admin'], required: true },
    phone: String,
    address: String,
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization' },
    location: point,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
userSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('User', userSchema);
