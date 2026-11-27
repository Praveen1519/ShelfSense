/**
 * toolRegistry.js
 * Defines all Gemini function-calling tool declarations and their DB-backed executors.
 *
 * Tools are grounded in real database queries — no hallucinated data.
 */

const Product = require('../../models/Product');
const Store = require('../../models/Store');
const Category = require('../../models/Category');

// ── Gemini Tool Declarations (schema passed to Gemini API) ────────────────────

const TOOL_DECLARATIONS = [
  {
    name: 'search_products',
    description: 'Search for products by name, brand, category, or keywords. Returns real-time availability from actual store inventory.',
    parameters: {
      type: 'OBJECT',
      properties: {
        query: {
          type: 'STRING',
          description: 'Product name, brand, or search keyword',
        },
        category: {
          type: 'STRING',
          description: 'Product category name (optional)',
        },
        maxPrice: {
          type: 'NUMBER',
          description: 'Maximum price filter in INR (optional)',
        },
        inStockOnly: {
          type: 'BOOLEAN',
          description: 'If true, only return products with available stock',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_product_details',
    description: 'Get detailed information about a specific product including real-time stock, price, and store location.',
    parameters: {
      type: 'OBJECT',
      properties: {
        productId: {
          type: 'STRING',
          description: 'The MongoDB ObjectId of the product',
        },
      },
      required: ['productId'],
    },
  },
  {
    name: 'find_stores_near_location',
    description: 'Find approved stores near a given city or location.',
    parameters: {
      type: 'OBJECT',
      properties: {
        city: {
          type: 'STRING',
          description: 'City name to search stores in',
        },
        limit: {
          type: 'NUMBER',
          description: 'Maximum number of stores to return (default 5)',
        },
      },
      required: ['city'],
    },
  },
  {
    name: 'compare_product_prices',
    description: 'Compare prices for a product across multiple stores.',
    parameters: {
      type: 'OBJECT',
      properties: {
        productName: {
          type: 'STRING',
          description: 'Product name or partial name to compare',
        },
        brand: {
          type: 'STRING',
          description: 'Brand name (optional) for more precise matching',
        },
      },
      required: ['productName'],
    },
  },
  {
    name: 'get_categories',
    description: 'Get the list of all product categories available in ShelfSense.',
    parameters: {
      type: 'OBJECT',
      properties: {},
    },
  },
];

// ── Tool Executors (real DB queries, not mocks) ────────────────────────────────

const executors = {
  search_products: async ({ query, category, maxPrice, inStockOnly }) => {
    try {
      const filter = {
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { brand: { $regex: query, $options: 'i' } },
          { description: { $regex: query, $options: 'i' } },
        ],
      };

      // Only from approved stores
      const approvedStores = await Store.find({ verificationStatus: 'APPROVED' }).select('_id');
      filter.store = { $in: approvedStores.map(s => s._id) };

      if (category) {
        const catObj = await Category.findOne({ name: { $regex: category, $options: 'i' } });
        if (catObj) filter.category = catObj._id;
      }

      if (maxPrice) {
        filter.sellingPrice = { $lte: parseFloat(maxPrice) };
      }

      let products = await Product.find(filter)
        .populate('category', 'name')
        .populate('store', 'name city address rating verificationStatus')
        .limit(10)
        .lean({ virtuals: true });

      if (inStockOnly) {
        products = products.filter(p => (p.stockQuantity - (p.reservedQuantity || 0)) > 0);
      }

      return {
        count: products.length,
        products: products.map(p => ({
          id: p._id.toString(),
          name: p.name,
          brand: p.brand,
          category: p.category?.name || '',
          sellingPrice: p.sellingPrice,
          mrp: p.mrp,
          availableStock: Math.max(0, p.stockQuantity - (p.reservedQuantity || 0)),
          availabilityStatus: p.stockQuantity - (p.reservedQuantity || 0) > 5 ? 'IN STOCK'
            : p.stockQuantity - (p.reservedQuantity || 0) >= 1 ? 'LOW STOCK' : 'OUT OF STOCK',
          store: p.store ? {
            id: p.store._id?.toString(),
            name: p.store.name,
            city: p.store.city,
            address: p.store.address,
            rating: p.store.rating,
          } : null,
        })),
      };
    } catch (err) {
      return { error: err.message, count: 0, products: [] };
    }
  },

  get_product_details: async ({ productId }) => {
    try {
      const product = await Product.findById(productId)
        .populate('category', 'name')
        .populate('store', 'name city address latitude longitude phone openingTime closingTime rating verificationStatus')
        .lean({ virtuals: true });

      if (!product) return { error: 'Product not found' };

      const available = Math.max(0, product.stockQuantity - (product.reservedQuantity || 0));

      return {
        id: product._id.toString(),
        name: product.name,
        brand: product.brand,
        description: product.description,
        category: product.category?.name || '',
        sellingPrice: product.sellingPrice,
        mrp: product.mrp,
        discount: product.mrp > product.sellingPrice
          ? Math.round(((product.mrp - product.sellingPrice) / product.mrp) * 100)
          : 0,
        stockQuantity: product.stockQuantity,
        reservedQuantity: product.reservedQuantity || 0,
        availableStock: available,
        availabilityStatus: available > 5 ? 'IN STOCK' : available >= 1 ? 'LOW STOCK' : 'OUT OF STOCK',
        store: product.store ? {
          id: product.store._id?.toString(),
          name: product.store.name,
          city: product.store.city,
          address: product.store.address,
          phone: product.store.phone,
          openingTime: product.store.openingTime,
          closingTime: product.store.closingTime,
          rating: product.store.rating,
        } : null,
        images: product.images || [],
        rating: product.rating,
      };
    } catch (err) {
      return { error: err.message };
    }
  },

  find_stores_near_location: async ({ city, limit = 5 }) => {
    try {
      const stores = await Store.find({
        verificationStatus: 'APPROVED',
        city: { $regex: city, $options: 'i' },
        isActive: true,
      })
        .select('name city address phone openingTime closingTime rating description image')
        .limit(parseInt(limit, 10))
        .lean();

      return {
        count: stores.length,
        stores: stores.map(s => ({
          id: s._id.toString(),
          name: s.name,
          city: s.city,
          address: s.address,
          phone: s.phone,
          openingTime: s.openingTime,
          closingTime: s.closingTime,
          rating: s.rating,
        })),
      };
    } catch (err) {
      return { error: err.message, count: 0, stores: [] };
    }
  },

  compare_product_prices: async ({ productName, brand }) => {
    try {
      const filter = {
        name: { $regex: productName, $options: 'i' },
      };

      if (brand) {
        filter.brand = { $regex: brand, $options: 'i' };
      }

      const approvedStores = await Store.find({ verificationStatus: 'APPROVED' }).select('_id');
      filter.store = { $in: approvedStores.map(s => s._id) };

      const products = await Product.find(filter)
        .populate('store', 'name city address rating')
        .limit(10)
        .lean({ virtuals: true });

      return {
        count: products.length,
        comparisons: products.map(p => ({
          id: p._id.toString(),
          name: p.name,
          brand: p.brand,
          sellingPrice: p.sellingPrice,
          mrp: p.mrp,
          availableStock: Math.max(0, p.stockQuantity - (p.reservedQuantity || 0)),
          store: p.store ? {
            name: p.store.name,
            city: p.store.city,
            address: p.store.address,
            rating: p.store.rating,
          } : null,
        })).sort((a, b) => a.sellingPrice - b.sellingPrice),
      };
    } catch (err) {
      return { error: err.message, count: 0, comparisons: [] };
    }
  },

  get_categories: async () => {
    try {
      const categories = await Category.find().select('name slug image').lean();
      return {
        count: categories.length,
        categories: categories.map(c => ({ id: c._id.toString(), name: c.name, slug: c.slug })),
      };
    } catch (err) {
      return { error: err.message, categories: [] };
    }
  },
};

/**
 * executeToolCall — dispatches a Gemini function call to the right DB executor.
 * @param {string} name  — function name from Gemini response
 * @param {object} args  — arguments from Gemini
 * @returns {Promise<object>}  — DB-grounded result
 */
const executeToolCall = async (name, args) => {
  const executor = executors[name];
  if (!executor) {
    return { error: `Unknown tool: ${name}` };
  }
  return executor(args);
};

module.exports = { TOOL_DECLARATIONS, executeToolCall };
