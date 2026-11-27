const mongoose = require('mongoose');
const Reservation = require('../models/Reservation');
const Product = require('../models/Product');
const Notification = require('../models/Notification');
const { emitStockUpdate, emitReservationEvent } = require('../sockets/socketHandler');

const startReservationCleanup = () => {
  // Run every 30 seconds
  setInterval(async () => {
    try {
      if (mongoose.connection.readyState !== 1) return;
      const now = new Date();
      const expiredReservations = await Reservation.find({
        status: 'ACTIVE',
        expiresAt: { $lt: now },
      }).populate('product store customer');

      for (const res of expiredReservations) {
        // Atomically claim the expired reservation to prevent double-restoration race conditions
        const updatedRes = await Reservation.findOneAndUpdate(
          { _id: res._id, status: 'ACTIVE' },
          { status: 'EXPIRED' },
          { new: true }
        ).populate('product store customer');

        if (!updatedRes) continue; // Already cancelled or completed

        // Release reserved stock on product
        if (res.product) {
          const product = await Product.findById(res.product._id);
          if (product) {
            product.reservedQuantity = Math.max(0, (product.reservedQuantity || 0) - res.quantity);
            await product.save();

            // Populate store info for socket payload
            await product.populate('store category');
            emitStockUpdate(product);
          }
        }

        // Send notification to customer
        if (res.customer) {
          await Notification.create({
            user: res.customer._id,
            title: 'Reservation Expired',
            message: `Your reservation ${res.reservationCode} for ${res.product ? res.product.name : 'product'} has expired after 30 minutes.`,
            type: 'RESERVATION_EXPIRED',
          });
        }

        emitReservationEvent('reservationExpired', res);
        console.log(`[Reservation Cleanup] Reservation ${res.reservationCode} marked as EXPIRED.`);
      }
    } catch (error) {
      console.error('[Reservation Cleanup Error]:', error.message);
    }
  }, 30000);
};

module.exports = startReservationCleanup;
