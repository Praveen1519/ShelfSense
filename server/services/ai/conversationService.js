/**
 * conversationService.js
 * Manages multi-turn conversation history stored in MongoDB (Conversation model).
 * Provides context window management — keeps last N turns to prevent token overflow.
 */

const Conversation = require('../../models/Conversation');

const MAX_HISTORY_TURNS = 10; // Keep last 10 exchanges per session

/**
 * getOrCreateConversation — returns existing conversation or creates a new one.
 * @param {string|null} conversationId
 * @param {string|null} userId
 * @returns {Promise<import('../../models/Conversation').ConversationDocument>}
 */
const getOrCreateConversation = async (conversationId, userId = null) => {
  if (conversationId) {
    const existing = await Conversation.findById(conversationId);
    if (existing) return existing;
  }

  return Conversation.create({
    user: userId || null,
    history: [],
    metadata: {},
  });
};

/**
 * appendUserMessage — adds a user turn to conversation history.
 */
const appendUserMessage = async (conversation, message) => {
  conversation.history.push({ role: 'user', content: message, timestamp: new Date() });
  if (conversation.history.length > MAX_HISTORY_TURNS * 2) {
    conversation.history = conversation.history.slice(-MAX_HISTORY_TURNS * 2);
  }
  await conversation.save();
};

/**
 * appendAssistantMessage — adds an AI response turn to conversation history.
 */
const appendAssistantMessage = async (conversation, message, toolsUsed = []) => {
  conversation.history.push({
    role: 'assistant',
    content: message,
    toolsUsed,
    timestamp: new Date(),
  });
  conversation.lastActiveAt = new Date();
  if (conversation.history.length > MAX_HISTORY_TURNS * 2) {
    conversation.history = conversation.history.slice(-MAX_HISTORY_TURNS * 2);
  }
  await conversation.save();
};

/**
 * buildGeminiHistory — converts stored history to Gemini API multi-turn format.
 * Returns the last N turns as Gemini `contents` array.
 */
const buildGeminiHistory = (conversation) => {
  const turns = conversation.history.slice(-MAX_HISTORY_TURNS * 2);
  return turns.map(turn => ({
    role: turn.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: turn.content }],
  }));
};

/**
 * clearConversationHistory — resets conversation for a fresh start.
 */
const clearConversationHistory = async (conversationId) => {
  await Conversation.findByIdAndUpdate(conversationId, {
    history: [],
    lastActiveAt: new Date(),
  });
};

module.exports = {
  getOrCreateConversation,
  appendUserMessage,
  appendAssistantMessage,
  buildGeminiHistory,
  clearConversationHistory,
};
