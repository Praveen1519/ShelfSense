const mongoose = require('mongoose');

const storeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Store name is required'],
    trim: true,
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  email: {
    type: String,
    required: [true, 'Store email is required'],
    trim: true,
  },
  phone: {
    type: String,
    required: [true, 'Store phone number is required'],
    trim: true,
  },
  address: {
    type: String,
    required: [true, 'Store address is required'],
  },
  city: {
    type: String,
    required: [true, 'City is required'],
  },
  state: {
    type: String,
    required: [true, 'State is required'],
  },
  pincode: {
    type: String,
    required: [true, 'Pincode is required'],
  },
  latitude: {
    type: Number,
    required: true,
  },
  longitude: {
    type: Number,
    required: true,
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
    },
  },
  openingTime: {
    type: String,
    default: '09:00 AM',
  },
  closingTime: {
    type: String,
    default: '09:00 PM',
  },
  description: {
    type: String,
    default: '',
  },
  image: {
    type: String,
    default: '',
  },
  rating: {
    type: Number,
    default: 4.5,
    min: 0,
    max: 5,
  },
  numReviews: {
    type: Number,
    default: 0,
  },
  verificationStatus: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'],
    default: 'PENDING',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, { timestamps: true });

storeSchema.index({ location: '2dsphere' });
storeSchema.index({ name: 'text', city: 'text', address: 'text' });

storeSchema.virtual('isApproved').get(function() {
  return this.verificationStatus === 'APPROVED';
});

storeSchema.set('toJSON', { virtuals: true });
storeSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Store', storeSchema);
