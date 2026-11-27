const express = require('express');
const router = express.Router();
const Device = require('../models/Device');
const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// @route   GET /api/devices
// @desc    Get all devices for user
// @access  Private
router.get('/', async (req, res) => {
  try {
    const { status, zone, type } = req.query;

    let query = { owner: req.user.id };

    if (status) query.status = status;
    if (zone) query['location.zone'] = zone;
    if (type) query.type = type;

    const devices = await Device.find(query).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: devices.length,
      devices
    });
  } catch (error) {
    console.error('Error fetching devices:', error);
    res.status(500).json({ error: 'Error fetching devices' });
  }
});

// @route   GET /api/devices/:id
// @desc    Get single device
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const device = await Device.findOne({
      _id: req.params.id,
      owner: req.user.id
    });

    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    res.json({ success: true, device });
  } catch (error) {
    res.status(500).json({ error: 'Error fetching device' });
  }
});

// @route   POST /api/devices
// @desc    Create new device
// @access  Private
router.post('/', async (req, res) => {
  try {
    const deviceData = {
      ...req.body,
      owner: req.user.id
    };

    const device = await Device.create(deviceData);

    res.status(201).json({
      success: true,
      device
    });
  } catch (error) {
    console.error('Error creating device:', error);
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Device ID already exists' });
    }
    res.status(500).json({ error: 'Error creating device' });
  }
});

// @route   PUT /api/devices/:id
// @desc    Update device
// @access  Private
router.put('/:id', async (req, res) => {
  try {
    let device = await Device.findOne({
      _id: req.params.id,
      owner: req.user.id
    });

    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    device = await Device.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json({ success: true, device });
  } catch (error) {
    res.status(500).json({ error: 'Error updating device' });
  }
});

// @route   DELETE /api/devices/:id
// @desc    Delete device
// @access  Private
router.delete('/:id', async (req, res) => {
  try {
    const device = await Device.findOne({
      _id: req.params.id,
      owner: req.user.id
    });

    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    await device.deleteOne();

    res.json({ success: true, message: 'Device deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Error deleting device' });
  }
});

// @route   PATCH /api/devices/:id/arm
// @desc    Arm/disarm device
// @access  Private
router.patch('/:id/arm', async (req, res) => {
  try {
    const { isArmed } = req.body;

    const device = await Device.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      { isArmed },
      { new: true }
    );

    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    res.json({ success: true, device });
  } catch (error) {
    res.status(500).json({ error: 'Error updating device status' });
  }
});

// @route   GET /api/devices/:id/status
// @desc    Get device real-time status
// @access  Private
router.get('/:id/status', async (req, res) => {
  try {
    const device = await Device.findOne({
      _id: req.params.id,
      owner: req.user.id
    }).select('status battery lastSeen isArmed');

    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    res.json({ success: true, status: device });
  } catch (error) {
    res.status(500).json({ error: 'Error fetching device status' });
  }
});

module.exports = router;
