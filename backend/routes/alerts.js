const express = require('express');
const router = express.Router();
const Alert = require('../models/Alert');
const Device = require('../models/Device');
const { protect } = require('../middleware/auth');

router.use(protect);

// @route   GET /api/alerts
// @desc    Get all alerts for user's devices
// @access  Private
router.get('/', async (req, res) => {
  try {
    const { status, severity, type, startDate, endDate, limit = 50 } = req.query;

    // Get user's devices
    const devices = await Device.find({ owner: req.user.id }).select('_id');
    const deviceIds = devices.map(d => d._id);

    let query = { device: { $in: deviceIds } };

    if (status) query.status = status;
    if (severity) query.severity = severity;
    if (type) query.type = type;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const alerts = await Alert.find(query)
      .populate('device', 'name deviceId location')
      .populate('handledBy', 'username')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    // Get stats
    const stats = await Alert.aggregate([
      { $match: { device: { $in: deviceIds } } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      count: alerts.length,
      stats: stats.reduce((acc, curr) => {
        acc[curr._id] = curr.count;
        return acc;
      }, {}),
      alerts
    });
  } catch (error) {
    console.error('Error fetching alerts:', error);
    res.status(500).json({ error: 'Error fetching alerts' });
  }
});

// @route   GET /api/alerts/:id
// @desc    Get single alert
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const alert = await Alert.findById(req.params.id)
      .populate('device', 'name deviceId location')
      .populate('handledBy', 'username email');

    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    // Verify user owns the device
    const device = await Device.findById(alert.device._id);
    if (device.owner.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    res.json({ success: true, alert });
  } catch (error) {
    res.status(500).json({ error: 'Error fetching alert' });
  }
});

// @route   POST /api/alerts
// @desc    Create new alert (typically from IoT devices)
// @access  Private
router.post('/', async (req, res) => {
  try {
    const { deviceId, type, severity, description, details } = req.body;

    const device = await Device.findOne({ deviceId, owner: req.user.id });
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    const alert = await Alert.create({
      device: device._id,
      type,
      severity,
      description,
      details,
      location: device.location
    });

    const populatedAlert = await Alert.findById(alert._id)
      .populate('device', 'name deviceId location');

    // Emit socket event for real-time notification
    const io = req.app.get('io');
    if (io) {
      io.to(`user_${req.user.id}`).emit('newAlert', populatedAlert);
    }

    res.status(201).json({
      success: true,
      alert: populatedAlert
    });
  } catch (error) {
    console.error('Error creating alert:', error);
    res.status(500).json({ error: 'Error creating alert' });
  }
});

// @route   PATCH /api/alerts/:id/acknowledge
// @desc    Acknowledge an alert
// @access  Private
router.patch('/:id/acknowledge', async (req, res) => {
  try {
    const alert = await Alert.findById(req.params.id).populate('device');

    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    // Verify ownership
    const device = await Device.findById(alert.device._id);
    if (device.owner.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    alert.status = 'acknowledged';
    alert.acknowledgedAt = new Date();
    alert.handledBy = req.user.id;

    await alert.save();

    res.json({ success: true, alert });
  } catch (error) {
    res.status(500).json({ error: 'Error acknowledging alert' });
  }
});

// @route   PATCH /api/alerts/:id/resolve
// @desc    Resolve an alert
// @access  Private
router.patch('/:id/resolve', async (req, res) => {
  try {
    const { action, notes } = req.body;

    const alert = await Alert.findById(req.params.id).populate('device');

    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    // Verify ownership
    const device = await Device.findById(alert.device._id);
    if (device.owner.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    alert.status = 'resolved';
    alert.resolvedAt = new Date();
    alert.handledBy = req.user.id;
    alert.resolution = { action, notes };

    await alert.save();

    res.json({ success: true, alert });
  } catch (error) {
    res.status(500).json({ error: 'Error resolving alert' });
  }
});

// @route   GET /api/alerts/stats/summary
// @desc    Get alert statistics summary
// @access  Private
router.get('/stats/summary', async (req, res) => {
  try {
    const devices = await Device.find({ owner: req.user.id }).select('_id');
    const deviceIds = devices.map(d => d._id);

    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [total, last24hCount, last7dCount, bySeverity, byType] = await Promise.all([
      Alert.countDocuments({ device: { $in: deviceIds } }),
      Alert.countDocuments({ device: { $in: deviceIds }, createdAt: { $gte: last24h } }),
      Alert.countDocuments({ device: { $in: deviceIds }, createdAt: { $gte: last7d } }),
      Alert.aggregate([
        { $match: { device: { $in: deviceIds } } },
        { $group: { _id: '$severity', count: { $sum: 1 } } }
      ]),
      Alert.aggregate([
        { $match: { device: { $in: deviceIds } } },
        { $group: { _id: '$type', count: { $sum: 1 } } }
      ])
    ]);

    res.json({
      success: true,
      summary: {
        total,
        last24h: last24hCount,
        last7d: last7dCount,
        bySeverity: bySeverity.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {}),
        byType: byType.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {})
      }
    });
  } catch (error) {
    console.error('Error fetching alert stats:', error);
    res.status(500).json({ error: 'Error fetching statistics' });
  }
});

module.exports = router;
