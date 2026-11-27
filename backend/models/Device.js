const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema({
  deviceId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['tripwire', 'camera', 'sensor', 'gateway'],
    default: 'tripwire'
  },
  location: {
    zone: {
      type: String,
      required: true
    },
    coordinates: {
      latitude: Number,
      longitude: Number
    },
    description: String
  },
  status: {
    type: String,
    enum: ['online', 'offline', 'maintenance', 'error'],
    default: 'offline'
  },
  firmware: {
    version: String,
    lastUpdate: Date
  },
  battery: {
    level: {
      type: Number,
      min: 0,
      max: 100
    },
    lastCharged: Date,
    isCharging: Boolean
  },
  settings: {
    sensitivity: {
      type: Number,
      min: 1,
      max: 10,
      default: 5
    },
    alertThreshold: {
      type: Number,
      default: 3
    },
    captureImages: {
      type: Boolean,
      default: true
    },
    recordVideo: {
      type: Boolean,
      default: false
    }
  },
  lastSeen: {
    type: Date,
    default: Date.now
  },
  isArmed: {
    type: Boolean,
    default: false
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

// Index for quick queries
deviceSchema.index({ deviceId: 1, owner: 1 });
deviceSchema.index({ status: 1 });
deviceSchema.index({ 'location.zone': 1 });

module.exports = mongoose.model('Device', deviceSchema);
