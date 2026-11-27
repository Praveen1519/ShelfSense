const express = require('express');
const router = express.Router();
const {
  getUsers,
  getRetailers,
  approveRetailer,
  rejectRetailer,
  suspendRetailer,
  getAdminStats,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('ADMIN'));

router.get('/stats', getAdminStats);
router.get('/users', getUsers);
router.get('/retailers', getRetailers);
router.patch('/retailers/:id/approve', approveRetailer);
router.patch('/retailers/:id/reject', rejectRetailer);
router.patch('/retailers/:id/suspend', suspendRetailer);

module.exports = router;
