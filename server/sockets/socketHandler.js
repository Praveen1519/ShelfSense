let ioInstance = null;

const initSocket = (io) => {
  ioInstance = io;

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    // Join room for product live updates
    socket.on('joinProduct', (productId) => {
      if (productId) {
        socket.join(`product:${productId}`);
        console.log(`[Socket.IO] ${socket.id} joined product:${productId}`);
      }
    });

    // Leave room for product
    socket.on('leaveProduct', (productId) => {
      if (productId) {
        socket.leave(`product:${productId}`);
      }
    });

    // Join room for store live updates
    socket.on('joinStore', (storeId) => {
      if (storeId) {
        socket.join(`store:${storeId}`);
        console.log(`[Socket.IO] ${socket.id} joined store:${storeId}`);
      }
    });

    // Join room for user specific notifications
    socket.on('joinUser', (userId) => {
      if (userId) {
        socket.join(`user:${userId}`);
        console.log(`[Socket.IO] ${socket.id} joined user:${userId}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });
};

const getIO = () => {
  if (!ioInstance) {
    console.warn('[Socket.IO Warning] Socket.io not initialized yet');
  }
  return ioInstance;
};

// Helper emit methods
const emitStockUpdate = (productData) => {
  if (ioInstance) {
    const productId = productData._id || productData.id;
    // Broadcast to specific product room
    ioInstance.to(`product:${productId}`).emit('stockUpdated', productData);
    // Also broadcast to store room if available
    if (productData.store) {
      const storeId = productData.store._id || productData.store;
      ioInstance.to(`store:${storeId}`).emit('stockUpdated', productData);
    }
    // Also broadcast globally for real-time search page updates
    ioInstance.emit('globalStockUpdated', productData);
    console.log(`[Socket.IO Emit] stockUpdated broadcasted for product ${productId}`);
  }
};

const emitReservationEvent = (eventName, reservationData) => {
  if (ioInstance && reservationData) {
    const customerId = reservationData.customer._id || reservationData.customer;
    const storeId = reservationData.store._id || reservationData.store;

    // Notify customer
    ioInstance.to(`user:${customerId}`).emit(eventName, reservationData);
    // Notify retailer/store
    ioInstance.to(`store:${storeId}`).emit(eventName, reservationData);

    console.log(`[Socket.IO Emit] ${eventName} sent to user:${customerId} & store:${storeId}`);
  }
};

module.exports = {
  initSocket,
  getIO,
  emitStockUpdate,
  emitReservationEvent,
};
