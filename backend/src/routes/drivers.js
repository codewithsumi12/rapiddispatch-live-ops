const express = require('express');
const Driver = require('../models/Driver');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/drivers - all drivers with their current status
router.get('/', auth, async (req, res) => {
  try {
    const drivers = await Driver.find().sort({ name: 1 });
    res.json(drivers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
