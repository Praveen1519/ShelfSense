require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const { initSocket } = require('./sockets/socketHandler');
const startReservationCleanup = require('./services/reservationCleanup');

const PORT = process.env.PORT || 5001;

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Initialize socket handlers
initSocket(io);

// Start Reservation Cleanup background job
startReservationCleanup();

// Start server
server.listen(PORT, () => {
  console.log(`\n🛒  ShelfSense API Server running on port ${PORT}`);
  console.log(`📡  Socket.IO listening for real-time connections`);
  console.log(`🌐  Health: http://localhost:${PORT}/api/health\n`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('[Unhandled Rejection]:', err.message);
  server.close(() => process.exit(1));
});
