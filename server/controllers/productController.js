const Product = require('../models/Product');
const Store = require('../models/Store');
const Category = require('../models/Category');
const { calculateDistance } = require('../utils/haversine');
const { emitStockUpdate } = require('../sockets/socketHandler');

// @desc    Search and filter products across nearby stores
// @route   GET /api/products
// @access  Public
const getProducts = async (req, res, next) => {
  try {
    const {
      search,
      category,
      brand,
      storeId,
      minPrice,
      maxPrice,
      availability, // 'in_stock', 'low_stock', 'all'
      lat,
      lng,
      radius, // in kilometers
      sort, // 'nearest', 'price_asc', 'price_desc', 'rating', 'newest'
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { brand: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
      ];
    }

    if (category) {
      // Allow category ID or category name
      if (category.match(/^[0-9a-fA-F]{24}$/)) {
        filter.category = category;
      } else {
        const catObj = await Category.findOne({ name: { $regex: category, $options: 'i' } });
        if (catObj) filter.category = catObj._id;
      }
    }

    if (brand) {
      filter.brand = { $regex: brand, $options: 'i' };
    }

    if (storeId) {
      filter.store = storeId;
    }

    if (minPrice || maxPrice) {
      filter.sellingPrice = {};
      if (minPrice) filter.sellingPrice.$gte = parseFloat(minPrice);
      if (maxPrice) filter.sellingPrice.$lte = parseFloat(maxPrice);
    }

    // Only include products from APPROVED stores for public queries unless storeId specified
    const approvedStores = await Store.find({ verificationStatus: 'APPROVED' }).select('_id latitude longitude name city address rating');
    const approvedStoreIds = approvedStores.map(s => s._id.toString());
    const storeMap = new Map(approvedStores.map(s => [s._id.toString(), s]));

    if (!storeId) {
      filter.store = { $in: approvedStoreIds };
    }

    let products = await Product.find(filter)
      .populate('category', 'name image slug')
      .populate('store', 'name address city state latitude longitude verificationStatus rating image phone openingTime closingTime');

    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);

    // Format virtual fields and attach distance
    let formattedProducts = products.map((prod) => {
      const p = prod.toObject({ virtuals: true });
      if (p.store && userLat && userLng) {
        p.distance = calculateDistance(userLat, userLng, p.store.latitude, p.store.longitude);
      } else {
        p.distance = null;
      }
      return p;
    });

    // Availability filter
    if (availability === 'in_stock') {
      formattedProducts = formattedProducts.filter(p => p.availableStock > 0);
    } else if (availability === 'low_stock') {
      formattedProducts = formattedProducts.filter(p => p.availableStock >= 1 && p.availableStock <= 5);
    }

    // Radius filter (distance in km)
    if (radius && userLat && userLng) {
      const r = parseFloat(radius);
      formattedProducts = formattedProducts.filter(p => p.distance !== null && p.distance <= r);
    }

    // Sorting logic
    if (sort === 'nearest' && userLat && userLng) {
      formattedProducts.sort((a, b) => (a.distance || 9999) - (b.distance || 9999));
    } else if (sort === 'price_asc') {
      formattedProducts.sort((a, b) => a.sellingPrice - b.sellingPrice);
    } else if (sort === 'price_desc') {
      formattedProducts.sort((a, b) => b.sellingPrice - a.sellingPrice);
    } else if (sort === 'rating') {
      formattedProducts.sort((a, b) => b.rating - a.rating);
    } else if (sort === 'newest') {
      formattedProducts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else {
      // Default: prioritize in-stock and nearest
      formattedProducts.sort((a, b) => {
        if (a.availableStock > 0 && b.availableStock === 0) return -1;
        if (a.availableStock === 0 && b.availableStock > 0) return 1;
        if (userLat && userLng) {
          return (a.distance || 9999) - (b.distance || 9999);
        }
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
    }

    // Pagination
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedProducts = formattedProducts.slice(startIndex, startIndex + limitNum);

    res.json({
      success: true,
      count: formattedProducts.length,
      page: pageNum,
      pages: Math.ceil(formattedProducts.length / limitNum),
      data: paginatedProducts,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get product by ID
// @route   GET /api/products/:id
// @access  Public
const getProductById = async (req, res, next) => {
  try {
    const { lat, lng } = req.query;
    const product = await Product.findById(req.params.id)
      .populate('category', 'name image slug')
      .populate('store', 'name address city state pincode latitude longitude rating phone email openingTime closingTime image verificationStatus');

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const p = product.toObject({ virtuals: true });
    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);

    if (p.store && userLat && userLng) {
      p.distance = calculateDistance(userLat, userLng, p.store.latitude, p.store.longitude);
    } else {
      p.distance = null;
    }

    // Find other stores selling the same product or similar brand item for multi-store comparison
    const otherStoresProducts = await Product.find({
      _id: { $ne: p._id },
      $or: [
        { name: { $regex: p.name.split(' ')[0], $options: 'i' } },
        { brand: p.brand },
      ],
    })
      .populate('store', 'name address city latitude longitude rating verificationStatus')
      .limit(6);

    const formattedOthers = otherStoresProducts.map(other => {
      const obj = other.toObject({ virtuals: true });
      if (obj.store && userLat && userLng) {
        obj.distance = calculateDistance(userLat, userLng, obj.store.latitude, obj.store.longitude);
      } else {
        obj.distance = null;
      }
      return obj;
    });

    res.json({
      success: true,
      data: {
        product: p,
        otherStores: formattedOthers,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new product
// @route   POST /api/products
// @access  Private (RETAILER or ADMIN)
const createProduct = async (req, res, next) => {
  try {
    const { name, description, brand, category, sku, barcode, mrp, sellingPrice, stockQuantity, storeId } = req.body;

    let targetStoreId = storeId;
    if (req.user.role === 'RETAILER') {
      const store = await Store.findOne({ owner: req.user._id });
      if (!store) {
        return res.status(400).json({ success: false, message: 'Retailer does not have a registered store yet.' });
      }
      targetStoreId = store._id;
    }

    if (!targetStoreId) {
      return res.status(400).json({ success: false, message: 'Store ID is required.' });
    }

    let images = [];
    if (req.files && req.files.length > 0) {
      images = req.files.map(f => `/uploads/${f.filename}`);
    } else if (req.body.image) {
      images = Array.isArray(req.body.image) ? req.body.image : [req.body.image];
    } else {
      images = ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80'];
    }

    const product = await Product.create({
      name,
      description,
      brand,
      category,
      store: targetStoreId,
      sku: sku || `SKU-${Date.now().toString().slice(-6)}`,
      barcode: barcode || `BC-${Math.floor(100000000000 + Math.random() * 900000000000)}`,
      mrp: parseFloat(mrp),
      sellingPrice: parseFloat(sellingPrice),
      stockQuantity: parseInt(stockQuantity, 10),
      images,
    });

    await product.populate('category store');
    const pObj = product.toObject({ virtuals: true });
    
    // Broadcast stock update via Socket.IO
    emitStockUpdate(pObj);

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: pObj,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update product details
// @route   PUT /api/products/:id
// @access  Private (RETAILER or ADMIN)
const updateProduct = async (req, res, next) => {
  try {
    let product = await Product.findById(req.params.id).populate('store');
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Verify ownership
    if (req.user.role === 'RETAILER' && product.store.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this product' });
    }

    const fields = ['name', 'description', 'brand', 'category', 'sku', 'barcode', 'mrp', 'sellingPrice', 'stockQuantity'];
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        if (field === 'mrp' || field === 'sellingPrice') {
          product[field] = parseFloat(req.body[field]);
        } else if (field === 'stockQuantity') {
          product[field] = parseInt(req.body[field], 10);
        } else {
          product[field] = req.body[field];
        }
      }
    });

    if (req.files && req.files.length > 0) {
      const newImages = req.files.map(f => `/uploads/${f.filename}`);
      product.images = [...product.images, ...newImages];
    } else if (req.body.image) {
      const imgArray = Array.isArray(req.body.image) ? req.body.image : [req.body.image];
      product.images = imgArray;
    }

    await product.save();
    await product.populate('category store');

    const pObj = product.toObject({ virtuals: true });
    // Broadcast Socket.IO stock update
    emitStockUpdate(pObj);

    res.json({
      success: true,
      message: 'Product updated successfully',
      data: pObj,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Quick update stock quantity (Real-time trigger)
// @route   PATCH /api/products/:id/stock
// @access  Private (RETAILER or ADMIN)
const updateStock = async (req, res, next) => {
  try {
    const { stockQuantity } = req.body;
    if (stockQuantity === undefined || stockQuantity < 0) {
      return res.status(400).json({ success: false, message: 'Valid stock quantity is required.' });
    }

    let product = await Product.findById(req.params.id).populate('store');
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (req.user.role === 'RETAILER' && product.store.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    product.stockQuantity = parseInt(stockQuantity, 10);
    await product.save();
    await product.populate('category store');

    const pObj = product.toObject({ virtuals: true });
    // Emit real-time socket event!
    emitStockUpdate(pObj);

    res.json({
      success: true,
      message: 'Stock updated in real-time!',
      data: pObj,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private (RETAILER or ADMIN)
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate('store');
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (req.user.role === 'RETAILER' && product.store.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this product' });
    }

    await Product.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Product removed from store inventory',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  updateStock,
  deleteProduct,
};
