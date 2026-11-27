const Reservation = require('../models/Reservation');
const Product = require('../models/Product');
const Store = require('../models/Store');
const Notification = require('../models/Notification');
const { emitStockUpdate, emitReservationEvent } = require('../sockets/socketHandler');

// Helper to generate readable random code
const generateReservationCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'SS-RES-';
  for (let i = 0; i < 5; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// @desc    Create a new product reservation (Holds for 30 minutes)
// @route   POST /api/reservations
// @access  Private (CUSTOMER)
const createReservation = async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;
    const reqQty = parseInt(quantity, 10) || 1;

    const existingProduct = await Product.findById(productId).populate('store category');
    if (!existingProduct) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Check store verification
    if (existingProduct.store && existingProduct.store.verificationStatus !== 'APPROVED') {
      return res.status(400).json({ success: false, message: 'Store is not verified for public reservations.' });
    }

    // Atomically check availability and reserve stock to prevent overselling race conditions
    const product = await Product.findOneAndUpdate(
      {
        _id: productId,
        $expr: {
          $gte: [
            { $subtract: ['$stockQuantity', { $ifNull: ['$reservedQuantity', 0] }] },
            reqQty,
          ],
        },
      },
      {
        $inc: { reservedQuantity: reqQty },
      },
      { new: true }
    ).populate('store category');

    if (!product) {
      return res.status(400).json({
        success: false,
        message: 'Sorry! The requested quantity is no longer available.',
      });
    }

    // 30-minute expiry time
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
    const reservationCode = generateReservationCode();

    const reservation = await Reservation.create({
      customer: req.user._id,
      store: product.store._id,
      product: product._id,
      quantity: reqQty,
      price: product.sellingPrice,
      reservationCode,
      status: 'ACTIVE',
      expiresAt,
    });

    await reservation.populate('customer store product');

    // Create notifications for Customer and Store Owner
    await Notification.create({
      user: req.user._id,
      title: 'Reservation Confirmed! 🛒',
      message: `Your reservation (${reservationCode}) for ${product.name} at ${product.store.name} is confirmed. Held for 30 minutes!`,
      type: 'RESERVATION_CREATED',
    });

    if (product.store.owner) {
      await Notification.create({
        user: product.store.owner,
        title: 'New Product Reservation! 🏷️',
        message: `Customer ${req.user.name} reserved ${reqQty}x ${product.name} (Code: ${reservationCode}).`,
        type: 'RESERVATION_CREATED',
      });
    }

    const pObj = product.toObject({ virtuals: true });

    // Real-Time Socket.IO Updates
    emitStockUpdate(pObj);
    emitReservationEvent('reservationCreated', reservation);

    res.status(201).json({
      success: true,
      message: `Product successfully reserved for 30 minutes! Code: ${reservationCode}`,
      data: reservation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's reservations (Customer sees own, Retailer sees store's)
// @route   GET /api/reservations
// @access  Private
const getReservations = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};

    if (req.user.role === 'CUSTOMER') {
      filter.customer = req.user._id;
    } else if (req.user.role === 'RETAILER') {
      const store = await Store.findOne({ owner: req.user._id });
      if (!store) {
        return res.json({ success: true, count: 0, data: [] });
      }
      filter.store = store._id;
    }
    // Admin sees all reservations if ADMIN role

    if (status) {
      filter.status = status;
    }

    const reservations = await Reservation.find(filter)
      .populate('customer', 'name email phone')
      .populate('store', 'name address city phone email latitude longitude image')
      .populate('product', 'name brand images sellingPrice stockQuantity sku barcode')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: reservations.length,
      data: reservations,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single reservation details
// @route   GET /api/reservations/:id
// @access  Private
const getReservationById = async (req, res, next) => {
  try {
    const reservation = await Reservation.findById(req.params.id)
      .populate('customer', 'name email phone')
      .populate('store', 'name address city phone email latitude longitude image openingTime closingTime')
      .populate('product', 'name brand images sellingPrice stockQuantity sku barcode category');

    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found' });
    }

    const isCustomerOwner = reservation.customer && reservation.customer._id.toString() === req.user._id.toString();
    const isStoreOwner = reservation.store && reservation.store.owner && reservation.store.owner.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'ADMIN';

    if (!isCustomerOwner && !isStoreOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this reservation' });
    }

    res.json({
      success: true,
      data: reservation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel reservation
// @route   PATCH /api/reservations/:id/cancel
// @access  Private
const cancelReservation = async (req, res, next) => {
  try {
    const reservation = await Reservation.findById(req.params.id).populate('product store customer');
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found' });
    }

    const isCustomerOwner = reservation.customer && reservation.customer._id.toString() === req.user._id.toString();
    const isStoreOwner = reservation.store && reservation.store.owner && reservation.store.owner.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'ADMIN';

    if (!isCustomerOwner && !isStoreOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this reservation' });
    }

    // Atomically transition status from ACTIVE to CANCELLED to prevent duplicate stock release
    const updatedReservation = await Reservation.findOneAndUpdate(
      { _id: req.params.id, status: 'ACTIVE' },
      { status: 'CANCELLED', cancelledAt: new Date() },
      { new: true }
    ).populate('product store customer');

    if (!updatedReservation) {
      return res.status(400).json({ success: false, message: 'Reservation is no longer active or was already updated.' });
    }

    // Release reserved stock on product
    if (updatedReservation.product) {
      const product = await Product.findById(updatedReservation.product._id);
      if (product) {
        product.reservedQuantity = Math.max(0, (product.reservedQuantity || 0) - updatedReservation.quantity);
        await product.save();

        await product.populate('store category');
        emitStockUpdate(product.toObject({ virtuals: true }));
      }
    }

    // Notification
    await Notification.create({
      user: updatedReservation.customer._id,
      title: 'Reservation Cancelled',
      message: `Reservation ${updatedReservation.reservationCode} for ${updatedReservation.product ? updatedReservation.product.name : 'product'} has been cancelled.`,
      type: 'RESERVATION_CANCELLED',
    });

    emitReservationEvent('reservationCancelled', updatedReservation);

    res.json({
      success: true,
      message: 'Reservation cancelled successfully',
      data: updatedReservation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Complete reservation (Retailer marks as collected)
// @route   PATCH /api/reservations/:id/complete
// @access  Private (RETAILER or ADMIN)
const completeReservation = async (req, res, next) => {
  try {
    const reservation = await Reservation.findById(req.params.id).populate('product store customer');
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found' });
    }

    const isStoreOwner = reservation.store && reservation.store.owner && reservation.store.owner.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'ADMIN';

    if (!isStoreOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to complete reservations for this store' });
    }

    // Atomically transition status from ACTIVE to COMPLETED to prevent duplicate stock deduction
    const updatedReservation = await Reservation.findOneAndUpdate(
      { _id: req.params.id, status: 'ACTIVE' },
      { status: 'COMPLETED', completedAt: new Date() },
      { new: true }
    ).populate('product store customer');

    if (!updatedReservation) {
      return res.status(400).json({ success: false, message: 'Reservation is no longer active or was already updated.' });
    }

    // Deduct total stock quantity and release reserved stock
    if (updatedReservation.product) {
      const product = await Product.findById(updatedReservation.product._id);
      if (product) {
        product.stockQuantity = Math.max(0, product.stockQuantity - updatedReservation.quantity);
        product.reservedQuantity = Math.max(0, (product.reservedQuantity || 0) - updatedReservation.quantity);
        await product.save();

        await product.populate('store category');
        emitStockUpdate(product.toObject({ virtuals: true }));
      }
    }

    // Notification to customer
    await Notification.create({
      user: updatedReservation.customer._id,
      title: 'Item Collected! 🎉',
      message: `Your reservation ${updatedReservation.reservationCode} for ${updatedReservation.product ? updatedReservation.product.name : 'product'} has been marked as COMPLETED. Thank you for using ShelfSense!`,
      type: 'RESERVATION_COMPLETED',
    });

    emitReservationEvent('reservationCompleted', updatedReservation);

    res.json({
      success: true,
      message: 'Reservation completed successfully',
      data: updatedReservation,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createReservation,
  getReservations,
  getReservationById,
  cancelReservation,
  completeReservation,
};
