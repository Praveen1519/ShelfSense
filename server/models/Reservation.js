const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema({
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  store: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: true,
  },
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    default: 1,
    min: 1,
  },
  price: {
    type: Number,
    required: true,
  },
  reservationCode: {
    type: String,
    required: true,
    unique: true,
  },
  status: {
    type: String,
    enum: ['ACTIVE', 'COMPLETED', 'CANCELLED', 'EXPIRED'],
    default: 'ACTIVE',
  },
  expiresAt: {
    type: Date,
    required: true,
  },
  completedAt: {
    type: Date,
  },
  cancelledAt: {
    type: Date,
  },
}, { timestamps: true });

// Virtual alias so frontend can read res.reservedPrice
reservationSchema.virtual('reservedPrice').get(function() {
  return this.price;
});

reservationSchema.set('toJSON', { virtuals: true });
reservationSchema.set('toObject', { virtuals: true });

reservationSchema.index({ customer: 1 });
reservationSchema.index({ store: 1 });
reservationSchema.index({ status: 1 });
reservationSchema.index({ expiresAt: 1 });

module.exports = mongoose.model('Reservation', reservationSchema);
