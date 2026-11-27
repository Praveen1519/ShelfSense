const Review = require('../models/Review');
const Product = require('../models/Product');
const Store = require('../models/Store');

// @desc    Get reviews (for a product or store)
// @route   GET /api/reviews
// @access  Public
const getReviews = async (req, res, next) => {
  try {
    const { productId, storeId } = req.query;
    const filter = {};
    if (productId) filter.product = productId;
    if (storeId) filter.store = storeId;

    const reviews = await Review.find(filter)
      .populate('customer', 'name profileImage')
      .populate('product', 'name brand images')
      .populate('store', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: reviews.length, data: reviews });
  } catch (error) {
    next(error);
  }
};

// @desc    Create review
// @route   POST /api/reviews
// @access  Private (CUSTOMER)
const createReview = async (req, res, next) => {
  try {
    const { productId, storeId, rating, comment } = req.body;

    const existing = await Review.findOne({ customer: req.user._id, product: productId });
    if (existing) {
      return res.status(400).json({ success: false, message: 'You already reviewed this product.' });
    }

    const product = await Product.findById(productId);
    const store = await Store.findById(storeId);

    if (!product || !store) {
      return res.status(404).json({ success: false, message: 'Product or Store not found.' });
    }

    const review = await Review.create({
      customer: req.user._id,
      product: productId,
      store: storeId,
      rating: parseFloat(rating),
      comment,
    });

    // Recalculate product rating
    const allProductReviews = await Review.find({ product: productId });
    const avgRating = allProductReviews.reduce((sum, r) => sum + r.rating, 0) / allProductReviews.length;
    product.rating = Math.round(avgRating * 10) / 10;
    product.numReviews = allProductReviews.length;
    await product.save();

    // Recalculate store rating
    const allStoreReviews = await Review.find({ store: storeId });
    const avgStoreRating = allStoreReviews.reduce((sum, r) => sum + r.rating, 0) / allStoreReviews.length;
    store.rating = Math.round(avgStoreRating * 10) / 10;
    store.numReviews = allStoreReviews.length;
    await store.save();

    await review.populate('customer', 'name profileImage');

    res.status(201).json({ success: true, message: 'Review submitted!', data: review });
  } catch (error) {
    next(error);
  }
};

module.exports = { getReviews, createReview };
