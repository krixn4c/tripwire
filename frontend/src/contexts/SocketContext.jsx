import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (isAuthenticated && token) {
      const newSocket = io('http://localhost:5000', {
        auth: { token }
      });

      newSocket.on('connect', () => {
        console.log('Socket connected');
        setConnected(true);
      });

      newSocket.on('disconnect', () => {
        console.log('Socket disconnected');
        setConnected(false);
      });

      newSocket.on('newAlert', (alert) => {
        const severity = alert.severity || 'medium';
        const message = `${alert.description} - ${alert.device?.name || 'Device'}`;

        if (severity === 'critical') {
          toast.error(message, { duration: 6000 });
        } else if (severity === 'high') {
          toast.error(message, { duration: 4000 });
        } else {
          toast(message, { icon: '⚠️' });
        }
      });

      newSocket.on('deviceUpdate', (data) => {
        console.log('Device update:', data);
      });

      newSocket.on('statusUpdate', (status) => {
        console.log('Status update:', status);
      });

      setSocket(newSocket);

      return () => {
        newSocket.close();
      };
    }
  }, [isAuthenticated, token]);

  const subscribeToDevice = (deviceId) => {
    if (socket) {
      socket.emit('subscribeToDevice', deviceId);
    }
  };

  const unsubscribeFromDevice = (deviceId) => {
    if (socket) {
      socket.emit('unsubscribeFromDevice', deviceId);
    }
  };

  const value = {
    socket,
    connected,
    subscribeToDevice,
    unsubscribeFromDevice
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};
