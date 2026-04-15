const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  phone: {
    type: String,
    required: true,
    unique: true,
    match: /^[6-9]\d{9}$/
  },
  name: {
    type: String,
    default: ''
  },
  stamps: {
    type: Number,
    default: 0,
    min: 0,
    max: 10
  },
  totalPurchases: {
    type: Number,
    default: 0
  },
  redemptions: {
    type: Number,
    default: 0
  },
  // When stamps hit 10, this is set to 7 days from now
  redeemableUntil: {
    type: Date,
    default: null
  },
  lastVisit: {
    type: Date,
    default: Date.now
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Virtual to check if customer can redeem (10 stamps AND within 7-day window)
customerSchema.virtual('canRedeem').get(function() {
  if (this.stamps < 10) return false;
  if (!this.redeemableUntil) return true; // legacy customers without the field
  return new Date() <= this.redeemableUntil;
});

// Virtual to check if expired
customerSchema.virtual('redeemExpired').get(function() {
  if (this.stamps < 10) return false;
  if (!this.redeemableUntil) return false;
  return new Date() > this.redeemableUntil;
});

// Virtual for days remaining to redeem
customerSchema.virtual('daysToRedeem').get(function() {
  if (this.stamps < 10 || !this.redeemableUntil) return null;
  const diff = this.redeemableUntil - new Date();
  if (diff <= 0) return 0;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
});

// Ensure virtuals are included in JSON
customerSchema.set('toJSON', { virtuals: true });
customerSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Customer', customerSchema);
