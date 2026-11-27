const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User');
const Device = require('./models/Device');
const Alert = require('./models/Alert');

const mockData = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Device.deleteMany({});
    await Alert.deleteMany({});

    console.log('Cleared existing data');

    // Create demo user
    const demoUser = await User.create({
      username: 'demo',
      email: 'demo@tripwire.com',
      password: 'demo123',
      phone: '+1234567890',
      role: 'admin'
    });

    console.log('✓ Created demo user (email: demo@tripwire.com, password: demo123)');

    // Create mock devices
    const devices = [
      {
        deviceId: 'TRIP-001',
        name: 'Front Door Sensor',
        type: 'tripwire',
        location: {
          zone: 'Zone A - Main Entrance',
          coordinates: { latitude: 40.7128, longitude: -74.0060 },
          description: 'Main entrance monitoring'
        },
        status: 'online',
        firmware: { version: '1.2.3', lastUpdate: new Date('2026-11-20') },
        battery: { level: 85, lastCharged: new Date('2026-11-25'), isCharging: false },
        settings: { sensitivity: 7, alertThreshold: 3, captureImages: true },
        isArmed: true,
        lastSeen: new Date(),
        owner: demoUser._id
      },
      {
        deviceId: 'TRIP-002',
        name: 'Back Door Sensor',
        type: 'tripwire',
        location: {
          zone: 'Zone B - Back Entrance',
          coordinates: { latitude: 40.7129, longitude: -74.0061 },
          description: 'Back door security'
        },
        status: 'online',
        firmware: { version: '1.2.3', lastUpdate: new Date('2026-11-20') },
        battery: { level: 92, lastCharged: new Date('2026-11-26'), isCharging: false },
        settings: { sensitivity: 8, alertThreshold: 2, captureImages: true },
        isArmed: true,
        lastSeen: new Date(),
        owner: demoUser._id
      },
      {
        deviceId: 'TRIP-003',
        name: 'Warehouse East Wing',
        type: 'tripwire',
        location: {
          zone: 'Zone C - Warehouse',
          coordinates: { latitude: 40.7130, longitude: -74.0062 },
          description: 'East wing perimeter'
        },
        status: 'online',
        firmware: { version: '1.2.2', lastUpdate: new Date('2026-11-15') },
        battery: { level: 45, lastCharged: new Date('2026-11-20'), isCharging: false },
        settings: { sensitivity: 6, alertThreshold: 4, captureImages: true },
        isArmed: true,
        lastSeen: new Date(),
        owner: demoUser._id
      },
      {
        deviceId: 'TRIP-004',
        name: 'Parking Lot Monitor',
        type: 'camera',
        location: {
          zone: 'Zone D - Parking',
          coordinates: { latitude: 40.7125, longitude: -74.0065 },
          description: 'Parking lot surveillance'
        },
        status: 'online',
        firmware: { version: '1.2.3', lastUpdate: new Date('2026-11-20') },
        battery: { level: 100, isCharging: true },
        settings: { sensitivity: 5, alertThreshold: 3, captureImages: true, recordVideo: true },
        isArmed: true,
        lastSeen: new Date(),
        owner: demoUser._id
      },
      {
        deviceId: 'TRIP-005',
        name: 'Side Gate Sensor',
        type: 'tripwire',
        location: {
          zone: 'Zone A - Main Entrance',
          coordinates: { latitude: 40.7127, longitude: -74.0063 },
          description: 'Side gate access point'
        },
        status: 'offline',
        firmware: { version: '1.2.1', lastUpdate: new Date('2026-11-10') },
        battery: { level: 15, lastCharged: new Date('2026-11-18'), isCharging: false },
        settings: { sensitivity: 7, alertThreshold: 3, captureImages: false },
        isArmed: false,
        lastSeen: new Date('2026-11-26T10:30:00'),
        owner: demoUser._id
      },
      {
        deviceId: 'TRIP-006',
        name: 'Roof Access Monitor',
        type: 'sensor',
        location: {
          zone: 'Zone E - Rooftop',
          coordinates: { latitude: 40.7131, longitude: -74.0064 },
          description: 'Roof access door'
        },
        status: 'online',
        firmware: { version: '1.2.3', lastUpdate: new Date('2026-11-20') },
        battery: { level: 78, lastCharged: new Date('2026-11-24'), isCharging: false },
        settings: { sensitivity: 9, alertThreshold: 1, captureImages: true },
        isArmed: true,
        lastSeen: new Date(),
        owner: demoUser._id
      },
      {
        deviceId: 'TRIP-007',
        name: 'Loading Dock Sensor',
        type: 'tripwire',
        location: {
          zone: 'Zone C - Warehouse',
          coordinates: { latitude: 40.7132, longitude: -74.0066 },
          description: 'Loading dock area'
        },
        status: 'maintenance',
        firmware: { version: '1.1.9', lastUpdate: new Date('2026-10-15') },
        battery: { level: 65, lastCharged: new Date('2026-11-23'), isCharging: false },
        settings: { sensitivity: 6, alertThreshold: 4, captureImages: true },
        isArmed: false,
        lastSeen: new Date('2026-11-27T08:00:00'),
        owner: demoUser._id
      },
      {
        deviceId: 'TRIP-008',
        name: 'Emergency Exit Monitor',
        type: 'tripwire',
        location: {
          zone: 'Zone B - Back Entrance',
          coordinates: { latitude: 40.7126, longitude: -74.0067 },
          description: 'Emergency exit door'
        },
        status: 'online',
        firmware: { version: '1.2.3', lastUpdate: new Date('2026-11-20') },
        battery: { level: 88, lastCharged: new Date('2026-11-25'), isCharging: false },
        settings: { sensitivity: 8, alertThreshold: 2, captureImages: true },
        isArmed: true,
        lastSeen: new Date(),
        owner: demoUser._id
      }
    ];

    const createdDevices = await Device.insertMany(devices);
    console.log(`✓ Created ${createdDevices.length} mock devices`);

    // Generate mock alerts for the past 30 days
    const alerts = [];
    const alertTypes = ['intrusion', 'tampering', 'low_battery', 'offline', 'system_error'];
    const severities = ['critical', 'high', 'medium', 'low'];
    const statuses = ['new', 'acknowledged', 'resolved'];

    // Helper function to generate random date in past N days
    const randomDate = (days) => {
      const date = new Date();
      date.setDate(date.getDate() - Math.floor(Math.random() * days));
      date.setHours(Math.floor(Math.random() * 24));
      date.setMinutes(Math.floor(Math.random() * 60));
      return date;
    };

    // Create 50 historical alerts
    for (let i = 0; i < 50; i++) {
      const device = createdDevices[Math.floor(Math.random() * createdDevices.length)];
      const alertType = alertTypes[Math.floor(Math.random() * alertTypes.length)];
      const severity = severities[Math.floor(Math.random() * severities.length)];
      const status = i < 10 ? 'new' : statuses[Math.floor(Math.random() * statuses.length)];
      const createdAt = randomDate(30);

      const descriptions = {
        intrusion: [
          'Motion detected in restricted area',
          'Unauthorized access attempt detected',
          'Perimeter breach detected',
          'Suspicious movement recorded'
        ],
        tampering: [
          'Device tampering detected',
          'Sensor disconnection attempt',
          'Physical interference detected'
        ],
        low_battery: [
          `Battery level critical: ${Math.floor(Math.random() * 20)}%`,
          'Battery requires immediate charging'
        ],
        offline: [
          'Device lost connection',
          'Communication timeout'
        ],
        system_error: [
          'Sensor malfunction detected',
          'System diagnostic failure'
        ]
      };

      const alert = {
        device: device._id,
        type: alertType,
        severity: severity,
        status: status,
        description: descriptions[alertType][Math.floor(Math.random() * descriptions[alertType].length)],
        details: {
          sensorData: {
            motion: alertType === 'intrusion',
            temperature: Math.floor(Math.random() * 10) + 20,
            timestamp: createdAt
          }
        },
        location: device.location,
        createdAt: createdAt
      };

      // Add resolution for resolved alerts
      if (status === 'resolved') {
        alert.handledBy = demoUser._id;
        alert.acknowledgedAt = new Date(createdAt.getTime() + 1000 * 60 * 15); // 15 min after
        alert.resolvedAt = new Date(createdAt.getTime() + 1000 * 60 * 45); // 45 min after
        alert.resolution = {
          action: 'Investigated - false alarm',
          notes: 'Verified with security personnel'
        };
      } else if (status === 'acknowledged') {
        alert.handledBy = demoUser._id;
        alert.acknowledgedAt = new Date(createdAt.getTime() + 1000 * 60 * 10);
      }

      alerts.push(alert);
    }

    // Add some recent critical alerts (last 24 hours)
    for (let i = 0; i < 5; i++) {
      const device = createdDevices[Math.floor(Math.random() * 3)]; // Use first 3 devices
      const createdAt = new Date();
      createdAt.setHours(createdAt.getHours() - Math.floor(Math.random() * 24));

      alerts.push({
        device: device._id,
        type: 'intrusion',
        severity: i < 2 ? 'critical' : 'high',
        status: 'new',
        description: 'URGENT: Intrusion detected - immediate response required',
        details: {
          sensorData: {
            motion: true,
            confidence: 95,
            timestamp: createdAt
          },
          imageUrl: 'https://via.placeholder.com/640x480?text=Security+Camera+Feed'
        },
        location: device.location,
        createdAt: createdAt
      });
    }

    await Alert.insertMany(alerts);
    console.log(`✓ Created ${alerts.length} mock alerts`);

    console.log('\n════════════════════════════════════════');
    console.log('✅ Mock data generated successfully!');
    console.log('════════════════════════════════════════');
    console.log('\nDemo Account Credentials:');
    console.log('  Email:    demo@tripwire.com');
    console.log('  Password: demo123');
    console.log('\nStatistics:');
    console.log(`  Users:   1`);
    console.log(`  Devices: ${createdDevices.length}`);
    console.log(`  Alerts:  ${alerts.length}`);
    console.log('\nYou can now:');
    console.log('  1. Start the backend: npm run dev');
    console.log('  2. Start the frontend: cd ../frontend && npm run dev');
    console.log('  3. Login at http://localhost:3000');
    console.log('════════════════════════════════════════\n');

    mongoose.connection.close();
    process.exit(0);

  } catch (error) {
    console.error('Error generating mock data:', error);
    process.exit(1);
  }
};

mockData();
