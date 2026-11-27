const mqtt = require('mqtt');
const Device = require('../models/Device');
const Alert = require('../models/Alert');
const socketService = require('./socketService');

let client;
let connected = false;

const initialize = (io) => {
  const brokerUrl = process.env.MQTT_BROKER_URL;

  // Skip MQTT if no broker URL is configured
  if (!brokerUrl) {
    console.log('⚠ MQTT broker not configured - skipping MQTT initialization');
    console.log('  Web interface will work normally without IoT device integration');
    console.log('  To enable MQTT: Set MQTT_BROKER_URL in your .env file');
    return;
  }

  const options = {
    username: process.env.MQTT_USERNAME,
    password: process.env.MQTT_PASSWORD,
    reconnectPeriod: 10000,
    connectTimeout: 5000
  };

  console.log(`Attempting to connect to MQTT broker: ${brokerUrl}`);

  client = mqtt.connect(brokerUrl, options);

  client.on('connect', () => {
    console.log('✓ Connected to MQTT broker');
    connected = true;

    // Subscribe to topics
    client.subscribe('tripwire/+/status', (err) => {
      if (err) console.error('Subscribe error:', err);
    });

    client.subscribe('tripwire/+/alert', (err) => {
      if (err) console.error('Subscribe error:', err);
    });

    client.subscribe('tripwire/+/data', (err) => {
      if (err) console.error('Subscribe error:', err);
    });
  });

  client.on('message', async (topic, message) => {
    try {
      const parts = topic.split('/');
      const deviceId = parts[1];
      const messageType = parts[2];

      const data = JSON.parse(message.toString());

      switch (messageType) {
        case 'status':
          await handleStatusUpdate(deviceId, data);
          break;
        case 'alert':
          await handleAlert(deviceId, data);
          break;
        case 'data':
          await handleSensorData(deviceId, data);
          break;
      }
    } catch (error) {
      console.error('Error processing MQTT message:', error);
    }
  });

  client.on('error', (error) => {
    if (error.code === 'ECONNREFUSED') {
      console.log('⚠ MQTT broker not available - device communication disabled');
      console.log('  Install Mosquitto or configure MQTT_BROKER_URL to enable IoT features');
      // Disconnect to prevent repeated connection attempts
      if (client) {
        client.end(true);
      }
    } else {
      console.error('MQTT error:', error.message);
    }
    connected = false;
  });

  client.on('close', () => {
    if (connected) {
      console.log('MQTT connection closed');
    }
    connected = false;
  });
};

const handleStatusUpdate = async (deviceId, data) => {
  try {
    const device = await Device.findOne({ deviceId });

    if (!device) {
      console.log(`Device not found: ${deviceId}`);
      return;
    }

    device.status = data.status || 'online';
    device.lastSeen = new Date();

    if (data.battery) {
      device.battery = {
        ...device.battery,
        ...data.battery
      };
    }

    if (data.firmware) {
      device.firmware = data.firmware;
    }

    await device.save();

    // Emit real-time update
    socketService.emitDeviceStatus(device._id, {
      status: device.status,
      battery: device.battery,
      lastSeen: device.lastSeen
    });

    // Check for low battery
    if (device.battery && device.battery.level < 20) {
      await createLowBatteryAlert(device);
    }
  } catch (error) {
    console.error('Error handling status update:', error);
  }
};

const handleAlert = async (deviceId, data) => {
  try {
    const device = await Device.findOne({ deviceId }).populate('owner');

    if (!device) {
      console.log(`Device not found: ${deviceId}`);
      return;
    }

    const alert = await Alert.create({
      device: device._id,
      type: data.type || 'intrusion',
      severity: data.severity || 'high',
      description: data.description || 'Intrusion detected',
      details: {
        sensorData: data.sensorData,
        imageUrl: data.imageUrl,
        additionalInfo: data.additionalInfo
      },
      location: device.location
    });

    const populatedAlert = await Alert.findById(alert._id)
      .populate('device', 'name deviceId location');

    // Emit real-time alert
    socketService.emitAlert(device.owner._id, populatedAlert);

    console.log(`Alert created for device ${deviceId}`);
  } catch (error) {
    console.error('Error handling alert:', error);
  }
};

const handleSensorData = async (deviceId, data) => {
  try {
    const device = await Device.findOne({ deviceId });

    if (!device) return;

    device.lastSeen = new Date();
    await device.save();

    // Emit sensor data for real-time monitoring
    socketService.emitDeviceUpdate(device._id, {
      timestamp: new Date(),
      data
    });
  } catch (error) {
    console.error('Error handling sensor data:', error);
  }
};

const createLowBatteryAlert = async (device) => {
  // Check if there's already a recent low battery alert
  const recentAlert = await Alert.findOne({
    device: device._id,
    type: 'low_battery',
    createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
  });

  if (recentAlert) return;

  const alert = await Alert.create({
    device: device._id,
    type: 'low_battery',
    severity: 'medium',
    description: `Device battery low: ${device.battery.level}%`,
    details: {
      batteryLevel: device.battery.level
    },
    location: device.location
  });

  const owner = await Device.findById(device._id).select('owner').populate('owner');
  if (owner && owner.owner) {
    socketService.emitAlert(owner.owner._id, alert);
  }
};

const publishCommand = (deviceId, command, payload) => {
  if (!client || !connected) {
    console.error('MQTT client not connected');
    return false;
  }

  const topic = `tripwire/${deviceId}/command`;
  const message = JSON.stringify({ command, payload, timestamp: new Date() });

  client.publish(topic, message, { qos: 1 }, (err) => {
    if (err) {
      console.error('Error publishing command:', err);
    } else {
      console.log(`Command sent to ${deviceId}:`, command);
    }
  });

  return true;
};

const isConnected = () => connected;

module.exports = {
  initialize,
  publishCommand,
  isConnected
};
