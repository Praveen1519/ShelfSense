const express = require('express');
const router = express.Router();
const { getStores, getStoreById, getMyStore, createStore, updateStore } = require('../controllers/storeController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', getStores);
router.get('/my-store', protect, authorize('RETAILER'), getMyStore); // MUST be before /:id
router.post('/', protect, authorize('RETAILER'), createStore);
router.get('/:id', getStoreById);
router.put('/:id', protect, authorize('RETAILER', 'ADMIN'), upload.single('image'), updateStore);

module.exports = router;
