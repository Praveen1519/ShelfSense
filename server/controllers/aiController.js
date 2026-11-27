/**
 * aiController.js
 * REST controller for the AI shopping assistant.
 *
 * Routes:
 *   POST /api/ai/chat          — send a user message, get AI response + product cards
 *   GET  /api/ai/conversation/:id  — load conversation history
 *   DELETE /api/ai/conversation/:id — clear conversation history
 *   POST /api/ai/search        — semantic/hybrid search endpoint (direct, no chat)
 */

const { processUserMessage } = require('../services/ai/agentService');
const { hybridSearch } = require('../services/ai/retrievalService');
const { buildRecommendations } = require('../services/ai/rankingService');
const { generateEmbedding } = require('../services/ai/geminiService');
const { clearConversationHistory } = require('../services/ai/conversationService');
const Conversation = require('../models/Conversation');

// @desc    Send a message to the AI shopping assistant
// @route   POST /api/ai/chat
// @access  Public (optional auth for personalized memory)
const chat = async (req, res, next) => {
  try {
    const { message, conversationId, lat, lng } = req.body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Message is required.' });
    }

    if (message.length > 1000) {
      return res.status(400).json({ success: false, message: 'Message too long (max 1000 characters).' });
    }

    const userId = req.user?._id || null;
    const userContext = {
      lat: parseFloat(lat) || null,
      lng: parseFloat(lng) || null,
    };

    const result = await processUserMessage(
      message.trim(),
      conversationId || null,
      userId,
      userContext,
    );

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get conversation history
// @route   GET /api/ai/conversation/:id
// @access  Public
const getConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.id).lean();

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' });
    }

    // Only allow own conversation or anonymous
    if (conversation.user && req.user && conversation.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.json({
      success: true,
      data: {
        conversationId: conversation._id,
        history: conversation.history,
        lastActiveAt: conversation.lastActiveAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Clear conversation history
// @route   DELETE /api/ai/conversation/:id
// @access  Public
const clearConversation = async (req, res, next) => {
  try {
    await clearConversationHistory(req.params.id);
    res.json({ success: true, message: 'Conversation history cleared.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Semantic/hybrid search endpoint (without full chat pipeline)
// @route   POST /api/ai/search
// @access  Public
const semanticSearchEndpoint = async (req, res, next) => {
  try {
    const { query, lat, lng, limit = 10 } = req.body;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ success: false, message: 'Query is required.' });
    }

    // Try to get embedding for semantic search
    let queryEmbedding = null;
    try {
      queryEmbedding = await generateEmbedding(query.trim());
    } catch (_) {
      // Fallback to keyword-only
    }

    const { results, mode } = await hybridSearch(query.trim(), queryEmbedding, {}, parseInt(limit, 10));

    const ranked = buildRecommendations(results, parseInt(limit, 10), {
      userLat: parseFloat(lat) || null,
      userLng: parseFloat(lng) || null,
    });

    // Normalize output
    const products = ranked.map(p => ({
      id: p._id?.toString(),
      name: p.name,
      brand: p.brand,
      sellingPrice: p.sellingPrice,
      mrp: p.mrp,
      availableStock: Math.max(0, (p.stockQuantity || 0) - (p.reservedQuantity || 0)),
      availabilityStatus: Math.max(0, (p.stockQuantity || 0) - (p.reservedQuantity || 0)) > 5
        ? 'IN STOCK'
        : Math.max(0, (p.stockQuantity || 0) - (p.reservedQuantity || 0)) >= 1
          ? 'LOW STOCK'
          : 'OUT OF STOCK',
      store: p.store ? {
        id: p.store._id?.toString(),
        name: p.store.name,
        city: p.store.city,
        address: p.store.address,
        rating: p.store.rating,
      } : null,
      images: p.images || [],
      _rankScore: p._rankScore,
      _distance: p._distance || null,
    }));

    res.json({
      success: true,
      count: products.length,
      mode,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { chat, getConversation, clearConversation, semanticSearchEndpoint };
