import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext(null);

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [stockUpdates, setStockUpdates] = useState({});

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      console.log('[Socket.IO] Connected:', socket.id);
      if (user?._id) {
        socket.emit('joinUser', user._id);
      }
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    // Real-time stock update handler
    socket.on('globalStockUpdated', (productData) => {
      setStockUpdates(prev => ({
        ...prev,
        [productData._id]: productData,
      }));
    });

    socket.on('stockUpdated', (productData) => {
      setStockUpdates(prev => ({
        ...prev,
        [productData._id]: productData,
      }));
    });

    // Reservation events
    socket.on('reservationCreated', (data) => {
      if (user?.role === 'RETAILER') {
        toast.success(`New reservation: ${data.reservationCode}`, { duration: 5000 });
      }
    });

    socket.on('reservationExpired', (data) => {
      if (user?._id && data.customer?._id?.toString() === user._id?.toString()) {
        toast.error('Your reservation has expired!', { duration: 5000 });
      }
    });

    socket.on('reservationCancelled', (data) => {
      if (user?.role === 'RETAILER') {
        toast('A reservation was cancelled.', { icon: '⚠️', duration: 4000 });
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  const joinProductRoom = (productId) => {
    if (socketRef.current && productId) {
      socketRef.current.emit('joinProduct', productId);
    }
  };

  const leaveProductRoom = (productId) => {
    if (socketRef.current && productId) {
      socketRef.current.emit('leaveProduct', productId);
    }
  };

  const joinStoreRoom = (storeId) => {
    if (socketRef.current && storeId) {
      socketRef.current.emit('joinStore', storeId);
    }
  };

  return (
    <SocketContext.Provider value={{
      socket: socketRef.current,
      connected,
      stockUpdates,
      joinProductRoom,
      leaveProductRoom,
      joinStoreRoom,
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
