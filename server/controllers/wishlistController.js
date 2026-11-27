const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');

// @desc    Get customer wishlist
// @route   GET /api/wishlist
// @access  Private (CUSTOMER)
const getWishlist = async (req, res, next) => {
  try {
    let wishlist = await Wishlist.findOne({ customer: req.user._id })
      .populate({
        path: 'products',
        populate: [{ path: 'category', select: 'name' }, { path: 'store', select: 'name address city latitude longitude rating verificationStatus' }],
      });

    if (!wishlist) {
      wishlist = { customer: req.user._id, products: [] };
    }

    // Add virtual fields
    const products = (wishlist.products || []).map(p => p.toObject ? p.toObject({ virtuals: true }) : p);

    res.json({ success: true, count: products.length, data: products });
  } catch (error) {
    next(error);
  }
};

// @desc    Add product to wishlist
// @route   POST /api/wishlist
// @access  Private (CUSTOMER)
const addToWishlist = async (req, res, next) => {
  try {
    const { productId } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    let wishlist = await Wishlist.findOne({ customer: req.user._id });

    if (!wishlist) {
      wishlist = await Wishlist.create({ customer: req.user._id, products: [productId] });
    } else {
      if (wishlist.products.map(p => p.toString()).includes(productId)) {
        return res.status(400).json({ success: false, message: 'Product already in wishlist' });
      }
      wishlist.products.push(productId);
      await wishlist.save();
    }

    res.json({ success: true, message: 'Added to wishlist!', data: wishlist });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove product from wishlist
// @route   DELETE /api/wishlist/:productId
// @access  Private (CUSTOMER)
const removeFromWishlist = async (req, res, next) => {
  try {
    const wishlist = await Wishlist.findOne({ customer: req.user._id });
    if (!wishlist) {
      return res.status(404).json({ success: false, message: 'Wishlist not found' });
    }

    wishlist.products = wishlist.products.filter(p => p.toString() !== req.params.productId);
    await wishlist.save();

    res.json({ success: true, message: 'Removed from wishlist', data: wishlist });
  } catch (error) {
    next(error);
  }
};

module.exports = { getWishlist, addToWishlist, removeFromWishlist };
