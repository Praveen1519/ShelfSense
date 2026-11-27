/**
 * aiService.js
 * Client-side service for the ShelfSense AI shopping assistant API.
 */

import api from './api';

export const aiService = {
  /**
   * sendMessage — sends a user message to the AI assistant.
   * @param {string} message
   * @param {string|null} conversationId
   * @param {{ lat?: number, lng?: number }} userContext
   */
  sendMessage: (message, conversationId = null, userContext = {}) =>
    api.post('/ai/chat', {
      message,
      conversationId,
      lat: userContext.lat || null,
      lng: userContext.lng || null,
    }),

  /**
   * semanticSearch — direct hybrid search without chat context.
   * @param {string} query
   * @param {number} limit
   * @param {{ lat?: number, lng?: number }} userContext
   */
  semanticSearch: (query, limit = 10, userContext = {}) =>
    api.post('/ai/search', {
      query,
      limit,
      lat: userContext.lat || null,
      lng: userContext.lng || null,
    }),

  /**
   * getConversation — loads conversation history by ID.
   */
  getConversation: (conversationId) =>
    api.get(`/ai/conversation/${conversationId}`),

  /**
   * clearConversation — resets conversation history.
   */
  clearConversation: (conversationId) =>
    api.delete(`/ai/conversation/${conversationId}`),
};

export default aiService;
