/**
 * rankingService.js
 * Re-ranks retrieval results using multiple signals:
 *  - Availability (in-stock > low-stock > out-of-stock)
 *  - Distance (closer stores rank higher when user coords available)
 *  - Price competitiveness (discount percentage)
 *  - Store rating
 *  - Semantic relevance score (from retrieval)
 *
 * Uses weighted linear combination. Weights can be tuned for A/B testing.
 */

const { calculateDistance } = require('../../utils/haversine');

// Default ranking weights
const DEFAULT_WEIGHTS = {
  availability: 0.35,
  distance: 0.20,
  priceDiscount: 0.15,
  storeRating: 0.15,
  relevance: 0.15,
};

/**
 * scoreProduct — computes a 0–1 composite ranking score.
 * @param {object} product  — product with store, virtuals, similarity score
 * @param {object} options
 * @param {number} [options.userLat]
 * @param {number} [options.userLng]
 * @param {number} [options.maxDistanceKm=50]
 * @param {object} [options.weights]
 * @returns {number}  — 0 to 1 composite score (higher is better)
 */
const scoreProduct = (product, options = {}) => {
  const {
    userLat,
    userLng,
    maxDistanceKm = 50,
    weights = DEFAULT_WEIGHTS,
  } = options;

  // 1. Availability score
  const available = Math.max(0, (product.stockQuantity || 0) - (product.reservedQuantity || 0));
  let availScore = 0;
  if (available > 5) availScore = 1.0;
  else if (available > 0) availScore = 0.5;
  else availScore = 0;

  // 2. Distance score (1 = closest, 0 = beyond maxDistance or unknown)
  let distScore = 0.5; // neutral if no coords
  if (userLat && userLng && product.store?.latitude && product.store?.longitude) {
    const distKm = calculateDistance(userLat, userLng, product.store.latitude, product.store.longitude);
    product._distance = distKm;
    distScore = Math.max(0, 1 - distKm / maxDistanceKm);
  }

  // 3. Price discount score (how much % off MRP)
  let discountScore = 0;
  if (product.mrp > 0 && product.sellingPrice < product.mrp) {
    discountScore = Math.min(1, (product.mrp - product.sellingPrice) / product.mrp);
  }

  // 4. Store rating score (normalize 0–5 to 0–1)
  const ratingScore = Math.min(1, (product.store?.rating || 0) / 5);

  // 5. Semantic relevance score (from retrieval, 0–1)
  const relevanceScore = Math.min(1, product.similarity || product._textScore || 0.5);

  const composite =
    weights.availability * availScore +
    weights.distance * distScore +
    weights.priceDiscount * discountScore +
    weights.storeRating * ratingScore +
    weights.relevance * relevanceScore;

  return composite;
};

/**
 * rankResults — sorts products by composite score descending.
 * @param {Array} products
 * @param {object} options
 * @returns {Array}  — sorted products with _rankScore attached
 */
const rankResults = (products, options = {}) => {
  return products
    .map(p => ({ ...p, _rankScore: scoreProduct(p, options) }))
    .sort((a, b) => b._rankScore - a._rankScore);
};

/**
 * buildRecommendations — returns top N products ranked for the given user context.
 * @param {Array} products
 * @param {number} topN
 * @param {object} options
 * @returns {Array}
 */
const buildRecommendations = (products, topN = 10, options = {}) => {
  const ranked = rankResults(products, options);
  return ranked.slice(0, topN);
};

module.exports = { scoreProduct, rankResults, buildRecommendations, DEFAULT_WEIGHTS };
