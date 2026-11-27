const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  device: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Device',
    required: true
  },
  type: {
    type: String,
    enum: ['intrusion', 'tampering', 'low_battery', 'offline', 'system_error'],
    required: true
  },
  severity: {
    type: String,
    enum: ['critical', 'high', 'medium', 'low'],
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['new', 'acknowledged', 'investigating', 'resolved', 'false_positive'],
    default: 'new'
  },
  description: {
    type: String,
    required: true
  },
  details: {
    sensorData: mongoose.Schema.Types.Mixed,
    imageUrl: String,
    videoUrl: String,
    additionalInfo: mongoose.Schema.Types.Mixed
  },
  location: {
    zone: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  handledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  acknowledgedAt: Date,
  resolvedAt: Date,
  resolution: {
    action: String,
    notes: String
  },
  notifications: [{
    type: {
      type: String,
      enum: ['email', 'sms', 'push']
    },
    sentTo: String,
    sentAt: Date,
    status: String
  }]
}, {
  timestamps: true
});

// Indexes for efficient queries
alertSchema.index({ device: 1, createdAt: -1 });
alertSchema.index({ status: 1, severity: -1 });
alertSchema.index({ type: 1, createdAt: -1 });
alertSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Alert', alertSchema);
