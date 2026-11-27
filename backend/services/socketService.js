const jwt = require('jsonwebtoken');

let io;

const initialize = (socketIO) => {
  io = socketIO;

  io.use((socket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication error'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.userId}`);

    // Join user-specific room
    socket.join(`user_${socket.userId}`);

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.userId}`);
    });

    socket.on('subscribeToDevice', (deviceId) => {
      socket.join(`device_${deviceId}`);
      console.log(`User ${socket.userId} subscribed to device ${deviceId}`);
    });

    socket.on('unsubscribeFromDevice', (deviceId) => {
      socket.leave(`device_${deviceId}`);
      console.log(`User ${socket.userId} unsubscribed from device ${deviceId}`);
    });
  });
};

const emitDeviceUpdate = (deviceId, data) => {
  if (io) {
    io.to(`device_${deviceId}`).emit('deviceUpdate', data);
  }
};

const emitAlert = (userId, alert) => {
  if (io) {
    io.to(`user_${userId}`).emit('newAlert', alert);
  }
};

const emitDeviceStatus = (deviceId, status) => {
  if (io) {
    io.to(`device_${deviceId}`).emit('statusUpdate', status);
  }
};

module.exports = {
  initialize,
  emitDeviceUpdate,
  emitAlert,
  emitDeviceStatus
};
