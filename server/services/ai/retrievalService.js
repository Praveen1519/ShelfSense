/**
 * retrievalService.js
 * Hybrid retrieval engine combining:
 *  1. MongoDB $text keyword search
 *  2. Semantic cosine similarity (using stored embeddings)
 *  3. Reciprocal Rank Fusion (RRF) for result merging
 *
 * Falls back gracefully to keyword-only if embeddings are unavailable.
 */

const Product = require('../../models/Product');
const Store = require('../../models/Store');

/**
 * keywordSearch — MongoDB text index search + regex fallback.
 * @param {string} query
 * @param {object} filters  — additional MongoDB filter fields
 * @param {number} limit
 * @returns {Promise<Array>}
 */
const keywordSearch = async (query, filters = {}, limit = 20) => {
  const approvedStores = await Store.find({ verificationStatus: 'APPROVED' }).select('_id');
  const approvedIds = approvedStores.map(s => s._id);

  // Try $text index first (faster, ranked)
  try {
    const results = await Product.find({
      $text: { $search: query },
      store: { $in: approvedIds },
      ...filters,
    }, {
      score: { $meta: 'textScore' },
    })
      .sort({ score: { $meta: 'textScore' } })
      .populate('category', 'name')
      .populate('store', 'name city address rating latitude longitude')
      .limit(limit)
      .lean({ virtuals: true });

    if (results.length > 0) return results;
  } catch (_) {}

  // Fallback: regex search
  return Product.find({
    store: { $in: approvedIds },
    ...filters,
    $or: [
      { name: { $regex: query, $options: 'i' } },
      { brand: { $regex: query, $options: 'i' } },
      { description: { $regex: query, $options: 'i' } },
    ],
  })
    .populate('category', 'name')
    .populate('store', 'name city address rating latitude longitude')
    .limit(limit)
    .lean({ virtuals: true });
};

/**
 * cosineSimilarity — computes cosine similarity between two vectors.
 */
const cosineSimilarity = (vecA, vecB) => {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
};

/**
 * semanticSearch — searches by embedding similarity.
 * Returns products sorted by cosine similarity to query embedding.
 * @param {number[]} queryEmbedding
 * @param {number} limit
 * @returns {Promise<Array>}
 */
const semanticSearch = async (queryEmbedding, limit = 20) => {
  if (!queryEmbedding || queryEmbedding.length === 0) return [];

  const approvedStores = await Store.find({ verificationStatus: 'APPROVED' }).select('_id');
  const approvedIds = approvedStores.map(s => s._id);

  // Fetch products that have embeddings stored
  const products = await Product.find({
    store: { $in: approvedIds },
    embedding: { $exists: true, $ne: [] },
  })
    .populate('category', 'name')
    .populate('store', 'name city address rating latitude longitude')
    .lean({ virtuals: true });

  if (products.length === 0) return [];

  // Score by cosine similarity
  const scored = products.map(p => ({
    ...p,
    similarity: cosineSimilarity(queryEmbedding, p.embedding),
  }));

  return scored
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
};

/**
 * reciprocalRankFusion — merges two ranked result lists using RRF.
 * RRF score = Σ 1/(k + rank_i) for each list where k=60.
 * @param {Array} listA
 * @param {Array} listB
 * @param {number} k  — RRF constant (default 60)
 * @returns {Array}  — deduplicated, merged, re-ranked results
 */
const reciprocalRankFusion = (listA, listB, k = 60) => {
  const scoreMap = new Map();
  const docMap = new Map();

  const processRank = (list, weight = 1) => {
    list.forEach((doc, idx) => {
      const id = doc._id?.toString();
      if (!id) return;
      const score = weight / (k + idx + 1);
      scoreMap.set(id, (scoreMap.get(id) || 0) + score);
      if (!docMap.has(id)) docMap.set(id, doc);
    });
  };

  processRank(listA, 1.0);
  processRank(listB, 1.0);

  return Array.from(scoreMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => docMap.get(id))
    .filter(Boolean);
};

/**
 * hybridSearch — main entry point combining keyword + semantic + RRF.
 * @param {string} query
 * @param {number[]|null} queryEmbedding  — null means keyword-only fallback
 * @param {object} filters  — MongoDB filter additions
 * @param {number} limit
 * @returns {Promise<{ results: Array, mode: string }>}
 */
const hybridSearch = async (query, queryEmbedding = null, filters = {}, limit = 20) => {
  const [keywordResults, semanticResults] = await Promise.all([
    keywordSearch(query, filters, limit),
    queryEmbedding ? semanticSearch(queryEmbedding, limit) : Promise.resolve([]),
  ]);

  if (semanticResults.length === 0) {
    return { results: keywordResults.slice(0, limit), mode: 'keyword' };
  }

  const fused = reciprocalRankFusion(keywordResults, semanticResults);
  return { results: fused.slice(0, limit), mode: 'hybrid' };
};

module.exports = { keywordSearch, semanticSearch, hybridSearch, cosineSimilarity };
