/**
 * Conversation.js
 * Mongoose model for storing multi-turn AI chat history per user session.
 */

const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant'],
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  toolsUsed: [{
    type: String,
  }],
  timestamp: {
    type: Date,
    default: Date.now,
  },
}, { _id: false });

const conversationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true,
  },
  history: [messageSchema],
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  lastActiveAt: {
    type: Date,
    default: Date.now,
  },
}, { timestamps: true });

// Auto-expire anonymous conversations after 24h of inactivity
conversationSchema.index({ lastActiveAt: 1 }, { expireAfterSeconds: 86400 });

module.exports = mongoose.model('Conversation', conversationSchema);
