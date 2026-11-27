# ShelfSense — AI Architecture

## Overview

ShelfSense AI is a Gemini-powered shopping assistant grounded entirely in real MongoDB inventory data. It combines LLM reasoning with live database queries to provide accurate, hallucination-free product discovery.

```
User Message
    │
    ▼
┌───────────────────────────────────────────────────────────────┐
│                      agentService.js                          │
│                                                               │
│   1. Load conversation history (conversationService)          │
│   2. Call Gemini with function/tool declarations              │
│   3. If tool calls → execute against MongoDB (toolRegistry)   │
│   4. Send tool results back → Gemini final response           │
│   5. If no tools → hybrid retrieval (retrievalService)        │
│   6. Re-rank results (rankingService)                         │
│   7. Persist conversation turn                                │
└───────────────────────────────────────────────────────────────┘
    │
    ▼
{ text, products, toolsUsed, conversationId }
```

## Components

### 1. `geminiService.js`
- **Model:** `gemini-1.5-flash` (text generation + tool calling)
- **Embedding model:** `text-embedding-004` (768-dim vectors)
- **Modes:**
  - `generateText`: simple completion with system prompt
  - `generateStructuredOutput`: JSON mode with Zod schema validation
  - `callWithTools`: function calling with tool declarations
  - `continueWithToolResults`: multi-turn with tool responses
  - `generateEmbedding`: 768-dim embedding for semantic search

### 2. `toolRegistry.js`
Defines 5 DB-grounded tools that Gemini can call:

| Tool | Description | DB Query |
|------|-------------|----------|
| `search_products` | Search catalog by keyword/category/price | `Product.find()` with text regex |
| `get_product_details` | Full product details with real stock | `Product.findById()` |
| `find_stores_near_location` | Approved stores by city | `Store.find({ city: regex })` |
| `compare_product_prices` | Same product across stores | `Product.find({ name: regex })` |
| `get_categories` | All available categories | `Category.find()` |

**AI Safety:** Every tool only returns real DB results. No mock data.

### 3. `retrievalService.js`
Hybrid retrieval combining two approaches:

```
Query ──┬── Keyword Search ($text index + regex fallback)──┐
        │                                                   ├── RRF Fusion ── Results
        └── Semantic Search (cosine similarity)────────────┘
```

- **Reciprocal Rank Fusion (RRF):** `score = Σ 1/(k + rank)` where k=60
- **Fallback:** keyword-only when no embeddings exist
- **Filtering:** Only from `verificationStatus: 'APPROVED'` stores

### 4. `rankingService.js`
Multi-signal re-ranking with weighted combination:

| Signal | Weight | Description |
|--------|--------|-------------|
| Availability | 35% | In-stock > Low-stock > Out-of-stock |
| Distance | 20% | Closer stores rank higher |
| Price discount | 15% | % off MRP |
| Store rating | 15% | Normalized 0–5 to 0–1 |
| Semantic relevance | 15% | Cosine similarity or text score |

### 5. `conversationService.js`
- Stores conversation turns in MongoDB `Conversation` collection
- Maximum 10 exchange window (20 messages) to prevent token overflow
- Anonymous conversations auto-expire after 24h (TTL index)
- Converts stored history to Gemini `contents` array format

### 6. `embeddingService.js`
- Builds rich text from: `name + brand + description + category + price + SKU`
- Batch embeds entire product catalog with rate-limit respect
- Stores 768-dim vectors in `Product.embedding` field
- Used by `retrievalService` for semantic search

## AI Safety Guarantees

1. **No hallucinations:** Every product/price/inventory claim comes from an executor that queries MongoDB directly
2. **Tool results override LLM knowledge:** Gemini is explicitly told to use tool results, not prior training data
3. **Empty results handled:** If DB returns nothing, the AI says "no results found" — not invented alternatives
4. **Rate limiting:** 20 AI requests per minute per IP

## Data Flow

```
POST /api/ai/chat
  → agentService.processUserMessage()
      → conversationService.getOrCreateConversation()
      → geminiService.callWithTools(message, TOOL_DECLARATIONS)
          → Gemini 1.5 Flash
      → For each functionCall:
          → toolRegistry.executeToolCall(name, args)
              → Real MongoDB query
      → geminiService.continueWithToolResults(history, toolResults)
          → Gemini 1.5 Flash (final answer)
      → conversationService.appendAssistantMessage()
      → Return { text, products, toolsUsed, conversationId }
```

## Configuration

```bash
# Required in server/.env
GEMINI_API_KEY=your_key_from_https://aistudio.google.com/app/apikey
```

## Limitations

- Semantic search requires products to have pre-computed embeddings (run `embeddingService.embedAllProducts()` once after seeding)
- MongoDB Atlas Vector Search not used (client-side cosine similarity used instead — works for small catalogs up to ~10k products)
- No streaming responses (Gemini streams supported but not wired to frontend yet)
