const User = require('../models/User');
const Store = require('../models/Store');
const Product = require('../models/Product');
const Reservation = require('../models/Reservation');
const Notification = require('../models/Notification');

// @desc    Get all registered users
// @route   GET /api/admin/users
// @access  Private (ADMIN)
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all retailers and their store status
// @route   GET /api/admin/retailers
// @access  Private (ADMIN)
const getRetailers = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};

    if (status) {
      filter.verificationStatus = status;
    }

    const stores = await Store.find(filter).populate('owner', 'name email phone').sort({ createdAt: -1 });

    res.json({
      success: true,
      count: stores.length,
      data: stores,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve retailer store
// @route   PATCH /api/admin/retailers/:id/approve
// @access  Private (ADMIN)
const approveRetailer = async (req, res, next) => {
  try {
    const store = await Store.findById(req.params.id);
    if (!store) {
      return res.status(404).json({ success: false, message: 'Store not found' });
    }

    store.verificationStatus = 'APPROVED';
    await store.save();

    // Verify owner user as well
    const user = await User.findById(store.owner);
    if (user) {
      user.isVerified = true;
      await user.save();

      await Notification.create({
        user: user._id,
        title: 'Store Verified & Approved! 🟢',
        message: `Congratulations! Your store '${store.name}' has been verified by Admin. Your products are now visible to all customers on ShelfSense.`,
        type: 'RETAILER_APPROVED',
      });
    }

    res.json({
      success: true,
      message: `Store '${store.name}' approved successfully!`,
      data: store,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject retailer store
// @route   PATCH /api/admin/retailers/:id/reject
// @access  Private (ADMIN)
const rejectRetailer = async (req, res, next) => {
  try {
    const store = await Store.findById(req.params.id);
    if (!store) {
      return res.status(404).json({ success: false, message: 'Store not found' });
    }

    store.verificationStatus = 'REJECTED';
    await store.save();

    const user = await User.findById(store.owner);
    if (user) {
      await Notification.create({
        user: user._id,
        title: 'Store Verification Rejected',
        message: `Your store verification request for '${store.name}' was rejected by Admin. Please update your details and contact support.`,
        type: 'RETAILER_REJECTED',
      });
    }

    res.json({
      success: true,
      message: `Store '${store.name}' verification rejected.`,
      data: store,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Suspend retailer store
// @route   PATCH /api/admin/retailers/:id/suspend
// @access  Private (ADMIN)
const suspendRetailer = async (req, res, next) => {
  try {
    const store = await Store.findById(req.params.id);
    if (!store) {
      return res.status(404).json({ success: false, message: 'Store not found' });
    }

    store.verificationStatus = 'SUSPENDED';
    await store.save();

    res.json({
      success: true,
      message: `Store '${store.name}' has been suspended.`,
      data: store,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get system-wide analytics stats
// @route   GET /api/admin/stats
// @access  Private (ADMIN)
const getAdminStats = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'CUSTOMER' });
    const totalRetailers = await User.countDocuments({ role: 'RETAILER' });
    const totalStores = await Store.countDocuments();
    const approvedStores = await Store.countDocuments({ verificationStatus: 'APPROVED' });
    const pendingStores = await Store.countDocuments({ verificationStatus: 'PENDING' });
    const totalProducts = await Product.countDocuments();
    const totalReservations = await Reservation.countDocuments();
    const activeReservations = await Reservation.countDocuments({ status: 'ACTIVE' });
    const completedReservations = await Reservation.countDocuments({ status: 'COMPLETED' });
    const cancelledReservations = await Reservation.countDocuments({ status: 'CANCELLED' });

    res.json({
      success: true,
      data: {
        totalUsers,
        totalRetailers,
        totalStores,
        approvedStores,
        pendingStores,
        totalProducts,
        totalReservations,
        activeReservations,
        completedReservations,
        cancelledReservations,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUsers,
  getRetailers,
  approveRetailer,
  rejectRetailer,
  suspendRetailer,
  getAdminStats,
};
