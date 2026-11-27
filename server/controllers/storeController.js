const Store = require('../models/Store');
const Product = require('../models/Product');
const { calculateDistance } = require('../utils/haversine');

// @desc    Get all stores (with filters & location distance)
// @route   GET /api/stores
// @access  Public
const getStores = async (req, res, next) => {
  try {
    const { search, city, verificationStatus, lat, lng, radius } = req.query;
    const query = {};

    // By default, public only sees APPROVED stores unless specified
    if (verificationStatus) {
      query.verificationStatus = verificationStatus;
    } else {
      query.verificationStatus = 'APPROVED';
    }

    if (city) {
      query.city = { $regex: city, $options: 'i' };
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { address: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
      ];
    }

    let stores = await Store.find(query).populate('owner', 'name email phone');

    // Calculate distance if user lat/lng provided
    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);

    let formattedStores = stores.map((store) => {
      const storeObj = store.toObject();
      if (userLat && userLng) {
        storeObj.distance = calculateDistance(userLat, userLng, store.latitude, store.longitude);
      } else {
        storeObj.distance = null;
      }
      return storeObj;
    });

    // Filter by radius if provided
    if (radius && userLat && userLng) {
      const r = parseFloat(radius);
      formattedStores = formattedStores.filter(s => s.distance !== null && s.distance <= r);
    }

    // Sort by distance if user location is available
    if (userLat && userLng) {
      formattedStores.sort((a, b) => (a.distance || 9999) - (b.distance || 9999));
    }

    res.json({
      success: true,
      count: formattedStores.length,
      data: formattedStores,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get store by ID with its products
// @route   GET /api/stores/:id
// @access  Public
const getStoreById = async (req, res, next) => {
  try {
    const { lat, lng } = req.query;
    const store = await Store.findById(req.params.id).populate('owner', 'name email phone');

    if (!store) {
      return res.status(404).json({ success: false, message: 'Store not found' });
    }

    const products = await Product.find({ store: store._id }).populate('category');

    const storeObj = store.toObject();
    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);

    if (userLat && userLng) {
      storeObj.distance = calculateDistance(userLat, userLng, store.latitude, store.longitude);
    } else {
      storeObj.distance = null;
    }

    res.json({
      success: true,
      data: {
        store: storeObj,
        products,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged in retailer's store
// @route   GET /api/stores/my-store
// @access  Private (RETAILER)
const getMyStore = async (req, res, next) => {
  try {
    const store = await Store.findOne({ owner: req.user._id });
    if (!store) {
      return res.status(404).json({ success: false, message: 'No store registered for this retailer account yet.' });
    }
    res.json({
      success: true,
      data: store,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a store
// @route   POST /api/stores
// @access  Private (RETAILER)
const createStore = async (req, res, next) => {
  try {
    const existingStore = await Store.findOne({ owner: req.user._id });
    if (existingStore) {
      return res.status(400).json({ success: false, message: 'Retailer already has a registered store.' });
    }

    const { name, email, phone, address, city, state, pincode, latitude, longitude, openingTime, closingTime, description, image } = req.body;

    const lat = parseFloat(latitude) || 12.9716;
    const lng = parseFloat(longitude) || 77.5946;

    const store = await Store.create({
      name,
      owner: req.user._id,
      email: email || req.user.email,
      phone: phone || req.user.phone,
      address,
      city,
      state,
      pincode,
      latitude: lat,
      longitude: lng,
      location: {
        type: 'Point',
        coordinates: [lng, lat],
      },
      openingTime: openingTime || '09:00 AM',
      closingTime: closingTime || '09:00 PM',
      description,
      image,
      verificationStatus: 'PENDING',
    });

    res.status(201).json({
      success: true,
      message: 'Store created successfully! Pending admin approval.',
      data: store,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update store details
// @route   PUT /api/stores/:id
// @access  Private (RETAILER or ADMIN)
const updateStore = async (req, res, next) => {
  try {
    let store = await Store.findById(req.params.id);
    if (!store) {
      return res.status(404).json({ success: false, message: 'Store not found' });
    }

    // Ensure authorized owner or admin
    if (store.owner.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Not authorized to update this store' });
    }

    const fields = ['name', 'email', 'phone', 'address', 'city', 'state', 'pincode', 'openingTime', 'closingTime', 'description', 'image'];
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        store[field] = req.body[field];
      }
    });

    if (req.body.latitude !== undefined && req.body.longitude !== undefined) {
      store.latitude = parseFloat(req.body.latitude);
      store.longitude = parseFloat(req.body.longitude);
      store.location = {
        type: 'Point',
        coordinates: [store.longitude, store.latitude],
      };
    }

    if (req.file) {
      store.image = `/uploads/${req.file.filename}`;
    }

    await store.save();

    res.json({
      success: true,
      message: 'Store updated successfully',
      data: store,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStores,
  getStoreById,
  getMyStore,
  createStore,
  updateStore,
};
