const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  message: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: [
      'RESERVATION_CREATED',
      'RESERVATION_COMPLETED',
      'RESERVATION_CANCELLED',
      'RESERVATION_EXPIRED',
      'STOCK_LOW',
      'WISHLIST_RESTOCKED',
      'RETAILER_APPROVED',
      'RETAILER_REJECTED',
      'SYSTEM'
    ],
    default: 'SYSTEM',
  },
  isRead: {
    type: Boolean,
    default: false,
  },
}, { timestamps: true });

notificationSchema.index({ user: 1, isRead: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
