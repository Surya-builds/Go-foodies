const express = require('express');
const router = express.Router();
const Customer = require('../models/Customer');

// ============================================
// CUSTOMER-FACING ROUTES
// ============================================

// GET /api/customer/:phone — Look up stamps by phone
router.get('/customer/:phone', async (req, res) => {
  try {
    const customer = await Customer.findOne({ phone: req.params.phone });
    if (!customer) {
      return res.json({ found: false, stamps: 0, message: 'No stamps yet! Make your first purchase to start collecting.' });
    }

    // Check if 10 stamps expired (auto-reset the cycle)
    if (customer.redeemExpired) {
      customer.stamps = 0;
      customer.redeemableUntil = null;
      await customer.save();
    }

    res.json({
      found: true,
      phone: customer.phone,
      name: customer.name,
      stamps: customer.stamps,
      totalPurchases: customer.totalPurchases,
      redemptions: customer.redemptions,
      canRedeem: customer.canRedeem,
      redeemExpired: customer.redeemExpired,
      daysToRedeem: customer.daysToRedeem,
      redeemableUntil: customer.redeemableUntil,
      lastVisit: customer.lastVisit
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ============================================
// ADMIN ROUTES (PIN-protected via middleware)
// ============================================

// PIN verification middleware
const verifyPin = (req, res, next) => {
  const pin = req.headers['x-admin-pin'] || req.body.pin || req.query.pin;
  if (pin !== process.env.ADMIN_PIN) {
    return res.status(401).json({ error: 'Invalid admin PIN' });
  }
  next();
};

// POST /api/admin/verify-pin — Verify admin PIN
router.post('/admin/verify-pin', (req, res) => {
  const { pin } = req.body;
  if (pin === process.env.ADMIN_PIN) {
    res.json({ success: true, pinLength: process.env.ADMIN_PIN.length });
  } else {
    res.status(401).json({ error: 'Invalid PIN' });
  }
});

// GET /api/admin/pin-length — Get current PIN length
router.get('/admin/pin-length', (req, res) => {
  res.json({ length: process.env.ADMIN_PIN ? process.env.ADMIN_PIN.length : 4 });
});

// POST /api/admin/change-pin — Change admin PIN
router.post('/admin/change-pin', verifyPin, (req, res) => {
  const { newPin } = req.body;

  if (!newPin || (newPin.length !== 4 && newPin.length !== 6)) {
    return res.status(400).json({ error: 'PIN must be 4 or 6 digits' });
  }
  if (!/^\d+$/.test(newPin)) {
    return res.status(400).json({ error: 'PIN must contain only digits' });
  }

  // Update the PIN in the environment
  process.env.ADMIN_PIN = newPin;

  // Also update .env file for persistence
  const fs = require('fs');
  const path = require('path');
  const envPath = path.join(__dirname, '..', '..', '.env');

  try {
    let envContent = fs.readFileSync(envPath, 'utf8');
    envContent = envContent.replace(/ADMIN_PIN=\d+/, `ADMIN_PIN=${newPin}`);
    fs.writeFileSync(envPath, envContent);
  } catch (err) {
    // Continue even if file write fails — runtime PIN is updated
    console.log('Warning: Could not persist PIN to .env file');
  }

  res.json({ success: true, message: `PIN changed to ${newPin.length}-digit PIN successfully!` });
});

// POST /api/admin/add-stamp — Add a stamp to a customer
router.post('/admin/add-stamp', verifyPin, async (req, res) => {
  try {
    const { phone, name } = req.body;

    if (!phone || !/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ error: 'Valid 10-digit Indian phone number required' });
    }

    let customer = await Customer.findOne({ phone });

    if (!customer) {
      // Create new customer
      customer = new Customer({
        phone,
        name: name || '',
        stamps: 1,
        totalPurchases: 1,
        lastVisit: new Date()
      });
    } else {
      // Auto-reset expired stamps (repeat cycle — change #6)
      if (customer.redeemExpired) {
        customer.stamps = 0;
        customer.redeemableUntil = null;
      }

      if (customer.stamps >= 10) {
        return res.status(400).json({
          error: 'Customer has 10 stamps! Redeem the free dish first before adding more stamps.',
          canRedeem: true,
          stamps: customer.stamps
        });
      }
      customer.stamps += 1;
      customer.totalPurchases += 1;
      customer.lastVisit = new Date();
      if (name) customer.name = name;
    }

    // Set 7-day validity when reaching 10 stamps (change #7)
    if (customer.stamps === 10) {
      const deadline = new Date();
      deadline.setDate(deadline.getDate() + 7);
      customer.redeemableUntil = deadline;
    }

    await customer.save();

    const akatsukiMembers = [
      'Deidara', 'Sasori', 'Hidan', 'Kakuzu', 'Kisame',
      'Konan', 'Zetsu', 'Tobi', 'Pain', 'Itachi'
    ];

    res.json({
      success: true,
      phone: customer.phone,
      name: customer.name,
      stamps: customer.stamps,
      totalPurchases: customer.totalPurchases,
      unlockedMember: akatsukiMembers[customer.stamps - 1],
      canRedeem: customer.stamps >= 10,
      redeemableUntil: customer.redeemableUntil,
      message: customer.stamps >= 10
        ? '🔥 ITACHI UNLOCKED! Customer can redeem a FREE Cone Overloaded within 7 days!'
        : `Stamp ${customer.stamps}/10 added! ${akatsukiMembers[customer.stamps - 1]} unlocked!`
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error: ' + err.message });
  }
});

// POST /api/admin/redeem — Redeem free dish (resets stamps — starts new cycle, change #6)
router.post('/admin/redeem', verifyPin, async (req, res) => {
  try {
    const { phone } = req.body;
    const customer = await Customer.findOne({ phone });

    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    if (customer.stamps < 10) {
      return res.status(400).json({ error: `Customer only has ${customer.stamps}/10 stamps` });
    }

    // Check 7-day validity
    if (customer.redeemExpired) {
      // Expired — auto-reset without redeeming
      customer.stamps = 0;
      customer.redeemableUntil = null;
      await customer.save();
      return res.status(400).json({ error: 'Free dish expired! The 7-day window has passed. Stamps have been reset.' });
    }

    // Reset stamps to 0 for new cycle (change #6)
    customer.stamps = 0;
    customer.redemptions += 1;
    customer.redeemableUntil = null;
    customer.lastVisit = new Date();
    await customer.save();

    res.json({
      success: true,
      message: '🎉 Free Cone Overloaded redeemed! Stamps reset to 0 — new Akatsuki quest begins!',
      phone: customer.phone,
      name: customer.name,
      stamps: 0,
      totalPurchases: customer.totalPurchases,
      redemptions: customer.redemptions
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/admin/customers — List all customers
router.get('/admin/customers', verifyPin, async (req, res) => {
  try {
    const customers = await Customer.find().sort({ lastVisit: -1 });
    res.json({
      total: customers.length,
      customers: customers.map(c => ({
        phone: c.phone,
        name: c.name,
        stamps: c.stamps,
        totalPurchases: c.totalPurchases,
        redemptions: c.redemptions,
        canRedeem: c.canRedeem,
        redeemExpired: c.redeemExpired,
        daysToRedeem: c.daysToRedeem,
        redeemableUntil: c.redeemableUntil,
        lastVisit: c.lastVisit,
        createdAt: c.createdAt
      }))
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/admin/customer/:phone — Remove a customer
router.delete('/admin/customer/:phone', verifyPin, async (req, res) => {
  try {
    const result = await Customer.deleteOne({ phone: req.params.phone });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    res.json({ success: true, message: 'Customer deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/admin/stats — Dashboard stats
router.get('/admin/stats', verifyPin, async (req, res) => {
  try {
    const totalCustomers = await Customer.countDocuments();
    const totalPurchases = await Customer.aggregate([
      { $group: { _id: null, total: { $sum: '$totalPurchases' } } }
    ]);
    const totalRedemptions = await Customer.aggregate([
      { $group: { _id: null, total: { $sum: '$redemptions' } } }
    ]);
    const readyToRedeem = await Customer.countDocuments({ stamps: 10 });

    res.json({
      totalCustomers,
      totalPurchases: totalPurchases[0]?.total || 0,
      totalRedemptions: totalRedemptions[0]?.total || 0,
      readyToRedeem
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
