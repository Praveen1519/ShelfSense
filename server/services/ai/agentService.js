/**
 * agentService.js
 * Orchestrates the full AI shopping assistant pipeline:
 *  1. Load/create conversation with memory
 *  2. Build Gemini system prompt grounded in real data
 *  3. Try function/tool calling first
 *  4. If tools called → execute DB queries → send results back → get final answer
 *  5. If no tools → direct response (for greetings, follow-ups, etc.)
 *  6. Apply hybrid search + ranking for search intents
 *  7. Persist conversation history
 *  8. Return structured response with products and text
 */

const { generateText, callWithTools, continueWithToolResults, generateEmbedding } = require('./geminiService');
const { TOOL_DECLARATIONS, executeToolCall } = require('./toolRegistry');
const { getOrCreateConversation, appendUserMessage, appendAssistantMessage, buildGeminiHistory } = require('./conversationService');
const { hybridSearch } = require('./retrievalService');
const { buildRecommendations } = require('./rankingService');
const Product = require('../../models/Product');
const Store = require('../../models/Store');

// ── System prompt for the AI Shopping Assistant ───────────────────────────────
const SYSTEM_PROMPT = `You are ShelfSense AI — a helpful, knowledgeable shopping assistant for a real-time multi-store product availability platform.

Your capabilities:
- Search real product inventory from local stores
- Compare prices and availability across multiple stores
- Help customers find the best deals and nearby store locations
- Provide product recommendations based on preferences

Rules you MUST follow:
1. NEVER invent products, prices, store names, or stock numbers. All product data comes from actual database queries via tools.
2. ALWAYS use the available tools to fetch real data before answering product questions.
3. If a tool returns no results, say so honestly — do not make up alternatives.
4. For greeting/general questions, respond helpfully without tool calls.
5. Keep responses concise, friendly, and actionable.
6. When showing products, always mention their real-time availability status.
7. Recommend reservation when stock is low.

You have access to these tools:
- search_products: search the live product catalog
- get_product_details: get detailed info on a specific product
- find_stores_near_location: find approved stores by city
- compare_product_prices: compare prices across stores
- get_categories: get all product categories

Always ground your answer in real database results.`;

/**
 * processUserMessage — main agent pipeline.
 * @param {string} userMessage
 * @param {string|null} conversationId
 * @param {string|null} userId
 * @param {object} userContext  — { lat, lng } for distance ranking
 * @returns {Promise<{ conversationId, text, products, toolsUsed, mode }>}
 */
const processUserMessage = async (userMessage, conversationId = null, userId = null, userContext = {}) => {
  // 1. Load or create conversation
  const conversation = await getOrCreateConversation(conversationId, userId);
  await appendUserMessage(conversation, userMessage);

  // 2. Build conversation history for Gemini
  const history = buildGeminiHistory(conversation);
  // Remove the last user turn (we'll pass it as the new message)
  const previousHistory = history.slice(0, -1);

  // 3. Call Gemini with tools
  let text = null;
  let products = [];
  let toolsUsed = [];
  let mode = 'chat';

  try {
    const { text: directText, functionCalls } = await callWithTools(
      userMessage,
      TOOL_DECLARATIONS,
      SYSTEM_PROMPT,
    );

    if (functionCalls && functionCalls.length > 0) {
      // 4. Execute tool calls against real DB
      const toolResults = [];

      for (const call of functionCalls) {
        const result = await executeToolCall(call.name, call.args || {});
        toolResults.push({ name: call.name, response: result });
        toolsUsed.push(call.name);

        // Collect products from search/compare tools for UI cards
        if (call.name === 'search_products' && result.products) {
          products = [...products, ...result.products];
        } else if (call.name === 'compare_product_prices' && result.comparisons) {
          products = [...products, ...result.comparisons];
        } else if (call.name === 'get_product_details' && result.id) {
          products = [...products, result];
        }
      }

      // 5. Send tool results back to Gemini for final answer
      const contentsWithHistory = [
        ...previousHistory,
        { role: 'user', parts: [{ text: userMessage }] },
      ];
      text = await continueWithToolResults(contentsWithHistory, toolResults, SYSTEM_PROMPT);
      mode = 'tool_grounded';

    } else {
      // 6. No tool calls — might be a search intent we can handle via hybrid search
      text = directText;

      // Detect search intent via keywords
      const searchKeywords = /find|search|show|looking for|where|buy|get|available|stock|price/i;
      if (searchKeywords.test(userMessage) && userMessage.length > 3) {
        try {
          let queryEmbedding = null;
          try {
            queryEmbedding = await generateEmbedding(userMessage);
          } catch (_) {
            // Embedding failed — keyword-only fallback
          }

          const { results, mode: searchMode } = await hybridSearch(userMessage, queryEmbedding, {}, 10);
          mode = searchMode;

          if (results.length > 0) {
            const ranked = buildRecommendations(results, 6, {
              userLat: userContext.lat,
              userLng: userContext.lng,
            });
            products = ranked.map(p => ({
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
              _distance: p._distance || null,
            }));
          }
        } catch (_) {
          // Hybrid search failed — continue with direct answer
        }
      } else {
        mode = 'chat';
      }
    }
  } catch (error) {
    // Graceful degradation — Gemini unavailable
    console.error('[AgentService] Gemini call failed:', error.message);
    text = "I'm having trouble connecting to my AI backend right now. Please try again in a moment, or search for products directly using the search bar.";
    mode = 'error';
  }

  // 7. Deduplicate products by ID
  const seen = new Set();
  products = products.filter(p => {
    const id = p.id || p._id?.toString();
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  // 8. Persist assistant response
  await appendAssistantMessage(conversation, text || '', toolsUsed);

  return {
    conversationId: conversation._id.toString(),
    text: text || "I couldn't generate a response. Please try again.",
    products: products.slice(0, 6),
    toolsUsed,
    mode,
  };
};

module.exports = { processUserMessage };
