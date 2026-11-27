const express = require('express');
const router = express.Router();
const { getWishlist, addToWishlist, removeFromWishlist } = require('../controllers/wishlistController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', protect, authorize('CUSTOMER'), getWishlist);
router.post('/', protect, authorize('CUSTOMER'), addToWishlist);
router.delete('/:productId', protect, authorize('CUSTOMER'), removeFromWishlist);

module.exports = router;
