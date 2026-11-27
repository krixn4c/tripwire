const express = require('express');
const router = express.Router();
const Alert = require('../models/Alert');
const Device = require('../models/Device');
const { protect } = require('../middleware/auth');

router.use(protect);

// @route   GET /api/analytics/dashboard
// @desc    Get dashboard analytics
// @access  Private
router.get('/dashboard', async (req, res) => {
  try {
    const devices = await Device.find({ owner: req.user.id });
    const deviceIds = devices.map(d => d._id);

    const now = new Date();
    const last30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Device stats
    const deviceStats = {
      total: devices.length,
      online: devices.filter(d => d.status === 'online').length,
      offline: devices.filter(d => d.status === 'offline').length,
      armed: devices.filter(d => d.isArmed).length,
      lowBattery: devices.filter(d => d.battery && d.battery.level < 20).length
    };

    // Alert stats
    const alertStats = await Alert.aggregate([
      {
        $match: {
          device: { $in: deviceIds },
          createdAt: { $gte: last30d }
        }
      },
      {
        $facet: {
          total: [{ $count: 'count' }],
          bySeverity: [
            { $group: { _id: '$severity', count: { $sum: 1 } } }
          ],
          byStatus: [
            { $group: { _id: '$status', count: { $sum: 1 } } }
          ],
          byType: [
            { $group: { _id: '$type', count: { $sum: 1 } } }
          ],
          timeline: [
            {
              $group: {
                _id: {
                  $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
                },
                count: { $sum: 1 }
              }
            },
            { $sort: { _id: 1 } }
          ]
        }
      }
    ]);

    // Top zones by alerts
    const topZones = await Alert.aggregate([
      {
        $match: {
          device: { $in: deviceIds },
          createdAt: { $gte: last30d }
        }
      },
      {
        $group: {
          _id: '$location.zone',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    res.json({
      success: true,
      data: {
        devices: deviceStats,
        alerts: {
          total: alertStats[0].total[0]?.count || 0,
          bySeverity: alertStats[0].bySeverity.reduce((acc, curr) => {
            acc[curr._id] = curr.count;
            return acc;
          }, {}),
          byStatus: alertStats[0].byStatus.reduce((acc, curr) => {
            acc[curr._id] = curr.count;
            return acc;
          }, {}),
          byType: alertStats[0].byType.reduce((acc, curr) => {
            acc[curr._id] = curr.count;
            return acc;
          }, {}),
          timeline: alertStats[0].timeline
        },
        topZones
      }
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ error: 'Error fetching analytics' });
  }
});

// @route   GET /api/analytics/alerts/trends
// @desc    Get alert trends over time
// @access  Private
router.get('/alerts/trends', async (req, res) => {
  try {
    const { period = '7d' } = req.query;

    const devices = await Device.find({ owner: req.user.id }).select('_id');
    const deviceIds = devices.map(d => d._id);

    let daysBack = 7;
    if (period === '30d') daysBack = 30;
    if (period === '90d') daysBack = 90;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysBack);

    const trends = await Alert.aggregate([
      {
        $match: {
          device: { $in: deviceIds },
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            severity: '$severity'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.date': 1 } }
    ]);

    res.json({
      success: true,
      period,
      data: trends
    });
  } catch (error) {
    res.status(500).json({ error: 'Error fetching trends' });
  }
});

// @route   GET /api/analytics/devices/performance
// @desc    Get device performance metrics
// @access  Private
router.get('/devices/performance', async (req, res) => {
  try {
    const devices = await Device.find({ owner: req.user.id });
    const deviceIds = devices.map(d => d._id);

    const performance = await Promise.all(
      devices.map(async (device) => {
        const alertCount = await Alert.countDocuments({
          device: device._id,
          createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
        });

        const uptime = device.status === 'online'
          ? Math.floor((Date.now() - device.lastSeen) / 1000 / 60) // minutes
          : 0;

        return {
          deviceId: device.deviceId,
          name: device.name,
          zone: device.location.zone,
          status: device.status,
          alerts30d: alertCount,
          batteryLevel: device.battery?.level || null,
          uptime,
          lastSeen: device.lastSeen
        };
      })
    );

    res.json({
      success: true,
      data: performance
    });
  } catch (error) {
    res.status(500).json({ error: 'Error fetching device performance' });
  }
});

module.exports = router;
