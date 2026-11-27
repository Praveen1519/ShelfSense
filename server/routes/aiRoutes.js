/**
 * aiRoutes.js
 * Routes for the AI shopping assistant endpoints.
 */

const express = require('express');
const router = express.Router();
const { chat, getConversation, clearConversation, semanticSearchEndpoint } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

// Rate limit AI endpoints more aggressively (Gemini API has quotas)
const rateLimit = require('express-rate-limit');
const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20,             // 20 AI requests per minute per IP
  message: { success: false, message: 'Too many AI requests, please slow down.' },
});

// POST /api/ai/chat — optional auth (anon users can also chat)
router.post('/chat', aiLimiter, (req, res, next) => {
  // Try to populate req.user if token provided, but don't block unauthenticated
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    protect(req, res, (err) => {
      if (err) {
        req.user = null;
      }
      next();
    });
  } else {
    req.user = null;
    next();
  }
}, chat);

// POST /api/ai/search — hybrid semantic search
router.post('/search', aiLimiter, semanticSearchEndpoint);

// GET /api/ai/conversation/:id — load conversation history
router.get('/conversation/:id', getConversation);

// DELETE /api/ai/conversation/:id — clear conversation
router.delete('/conversation/:id', clearConversation);

module.exports = router;
