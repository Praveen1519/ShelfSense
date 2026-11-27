const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
  },
  description: {
    type: String,
    default: '',
  },
  brand: {
    type: String,
    required: [true, 'Brand is required'],
    trim: true,
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true,
  },
  store: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: true,
  },
  sku: {
    type: String,
    required: true,
    trim: true,
  },
  barcode: {
    type: String,
    default: '',
  },
  images: [{
    type: String,
  }],
  mrp: {
    type: Number,
    required: [true, 'MRP is required'],
    min: [0, 'MRP cannot be negative'],
  },
  sellingPrice: {
    type: Number,
    required: [true, 'Selling price is required'],
    min: [0, 'Price cannot be negative'],
  },
  stockQuantity: {
    type: Number,
    required: [true, 'Stock quantity is required'],
    min: [0, 'Stock cannot be negative'],
    default: 0,
  },
  reservedQuantity: {
    type: Number,
    default: 0,
    min: 0,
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
  // Semantic search embedding (768-dim vector from Gemini text-embedding-004)
  embedding: {
    type: [Number],
    default: undefined,
    select: false, // Don't include by default to keep payloads small
  },
}, { timestamps: true });

// Virtual to get real-time available stock
productSchema.virtual('availableStock').get(function () {
  const avail = this.stockQuantity - (this.reservedQuantity || 0);
  return avail > 0 ? avail : 0;
});

// Virtual to get visual status badge string
productSchema.virtual('availabilityStatus').get(function () {
  const avail = this.stockQuantity - (this.reservedQuantity || 0);
  if (avail > 5) return 'IN STOCK';
  if (avail >= 1) return 'LOW STOCK';
  return 'OUT OF STOCK';
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

productSchema.index({ name: 'text', brand: 'text', description: 'text' });
productSchema.index({ store: 1 });
productSchema.index({ category: 1 });
productSchema.index({ sellingPrice: 1 });

module.exports = mongoose.model('Product', productSchema);
