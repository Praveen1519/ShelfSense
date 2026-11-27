/**
 * embeddingService.js
 * Handles product embedding generation and storage.
 * Builds searchable text from product fields, generates Gemini embeddings,
 * and upserts them on the Product model's `embedding` field.
 *
 * Usage:
 *   const { embedProduct, embedAllProducts } = require('./embeddingService');
 *   await embedProduct(productId);  // embed a single product
 *   await embedAllProducts();       // batch embed entire catalog (run once / on schedule)
 */

const { generateEmbedding } = require('./geminiService');
const Product = require('../../models/Product');

/**
 * buildEmbeddingText — constructs a rich text string from product fields for embedding.
 * Include all searchable fields so the vector captures full product semantics.
 */
const buildEmbeddingText = (product) => {
  const parts = [
    product.name,
    product.brand,
    product.description,
    product.category?.name || '',
    `Price: ₹${product.sellingPrice}`,
    product.sku,
  ].filter(Boolean);
  return parts.join('. ');
};

/**
 * embedProduct — generates and saves embedding for a single product.
 * @param {string} productId
 * @returns {Promise<boolean>}  — true if successful
 */
const embedProduct = async (productId) => {
  const product = await Product.findById(productId).populate('category', 'name');
  if (!product) return false;

  const text = buildEmbeddingText(product);
  const embedding = await generateEmbedding(text);

  await Product.findByIdAndUpdate(productId, { embedding });
  return true;
};

/**
 * embedAllProducts — embeds all products in the catalog.
 * Respects Gemini rate limits by processing in batches with delays.
 * @param {number} batchSize
 * @param {number} delayMs
 * @returns {Promise<{ success: number, failed: number }>}
 */
const embedAllProducts = async (batchSize = 5, delayMs = 1000) => {
  const products = await Product.find({}).populate('category', 'name').lean();

  let success = 0;
  let failed = 0;

  for (let i = 0; i < products.length; i += batchSize) {
    const batch = products.slice(i, i + batchSize);
    const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    await Promise.allSettled(
      batch.map(async (product) => {
        try {
          const text = buildEmbeddingText(product);
          const embedding = await generateEmbedding(text);
          await Product.findByIdAndUpdate(product._id, { embedding });
          success++;
          console.log(`[Embedding] Embedded product: ${product.name}`);
        } catch (err) {
          failed++;
          console.error(`[Embedding] Failed for ${product.name}:`, err.message);
        }
      })
    );

    if (i + batchSize < products.length) {
      await delay(delayMs);
    }
  }

  console.log(`[Embedding] Done: ${success} embedded, ${failed} failed out of ${products.length} products.`);
  return { success, failed };
};

module.exports = { embedProduct, embedAllProducts, buildEmbeddingText };
