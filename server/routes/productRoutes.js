const express = require('express');
const router = express.Router();
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  updateStock,
  deleteProduct,
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', getProducts);
router.get('/:id', getProductById);
router.post('/', protect, authorize('RETAILER', 'ADMIN'), upload.array('images', 5), createProduct);
router.put('/:id', protect, authorize('RETAILER', 'ADMIN'), upload.array('images', 5), updateProduct);
router.patch('/:id/stock', protect, authorize('RETAILER', 'ADMIN'), updateStock);
router.delete('/:id', protect, authorize('RETAILER', 'ADMIN'), deleteProduct);

module.exports = router;
