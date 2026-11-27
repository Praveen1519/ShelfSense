const express = require('express');
const router = express.Router();
const {
  createReservation,
  getReservations,
  getReservationById,
  cancelReservation,
  completeReservation,
} = require('../controllers/reservationController');
const { protect, authorize } = require('../middleware/auth');

router.post('/', protect, authorize('CUSTOMER'), createReservation);
router.get('/', protect, getReservations);
router.get('/:id', protect, getReservationById);
router.patch('/:id/cancel', protect, cancelReservation);
router.patch('/:id/complete', protect, authorize('RETAILER', 'ADMIN'), completeReservation);

module.exports = router;
