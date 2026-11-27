const User = require('../models/User');
const Store = require('../models/Store');
const generateToken = require('../utils/generateToken');

// @desc    Register new user (Customer or Retailer)
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const { name, email, phone, password, role, storeName, address, city, state, pincode, latitude, longitude } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists with this email address' });
    }

    const userRole = role === 'RETAILER' ? 'RETAILER' : 'CUSTOMER';
    // Retailer is set to false for verification until Admin approves their store
    const isVerified = userRole === 'CUSTOMER';

    const user = await User.create({
      name,
      email,
      phone,
      password,
      role: userRole,
      isVerified,
    });

    // If registering as Retailer, also create initial store record
    let store = null;
    if (userRole === 'RETAILER' && storeName) {
      const lat = parseFloat(latitude) || 12.9716; // Default Bangalore coords if unspecified
      const lng = parseFloat(longitude) || 77.5946;

      store = await Store.create({
        name: storeName,
        owner: user._id,
        email: email,
        phone: phone,
        address: address || 'Retail Store Address',
        city: city || 'Bengaluru',
        state: state || 'Karnataka',
        pincode: pincode || '560001',
        latitude: lat,
        longitude: lng,
        location: {
          type: 'Point',
          coordinates: [lng, lat],
        },
        verificationStatus: 'PENDING',
      });
    }

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: userRole === 'RETAILER'
        ? 'Registration successful! Your retailer account and store are pending Admin approval.'
        : 'Registration successful!',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isVerified: user.isVerified,
        token,
        store: store ? store._id : null,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    // Check retailer verification status if role is RETAILER
    let store = null;
    if (user.role === 'RETAILER') {
      store = await Store.findOne({ owner: user._id });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profileImage: user.profileImage,
        isVerified: user.isVerified,
        store: store ? store._id : null,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    let store = null;
    if (user.role === 'RETAILER') {
      store = await Store.findOne({ owner: user._id });
    }

    res.json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profileImage: user.profileImage,
        isVerified: user.isVerified,
        store: store ? store : null,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    user.name = req.body.name || user.name;
    user.phone = req.body.phone || user.phone;
    if (req.body.profileImage !== undefined) {
      user.profileImage = req.body.profileImage;
    }

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profileImage: user.profileImage,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    if (!(await user.matchPassword(currentPassword))) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private / Public
const logoutUser = async (req, res, next) => {
  try {
    res.json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
  changePassword,
  logoutUser,
};
