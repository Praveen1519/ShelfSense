# ShelfSense — Interview Guide

## Project Summary

**ShelfSense** is a real-time multi-store product availability and reservation platform. Customers find products at nearby physical stores, see live stock, and reserve items before visiting.

**Tagline:** Find It Before You Go.

**Stack:** React + Vite, Node.js + Express, MongoDB + Mongoose, Socket.IO, Google Gemini API

---

## Q&A: Core Engineering

### How did you handle concurrent reservations to prevent overselling?

> "I used a MongoDB atomic `findOneAndUpdate` with an `$expr` condition that checks `stockQuantity - reservedQuantity >= requestedQty` before incrementing `reservedQuantity`. This is a single atomic operation — no race conditions are possible without transactions. If the condition fails, the operation returns null and the user gets a 'quantity unavailable' error."

```js
const product = await Product.findOneAndUpdate(
  { _id: productId, $expr: { $gte: [
    { $subtract: ['$stockQuantity', { $ifNull: ['$reservedQuantity', 0] }] },
    reqQty
  ]}},
  { $inc: { reservedQuantity: reqQty } },
  { new: true }
);
```

### How does reservation expiry work?

> "A `setInterval` runs every 30 seconds to find `ACTIVE` reservations past their `expiresAt` timestamp. For each, it uses another atomic `findOneAndUpdate` with `{ status: 'ACTIVE' }` condition before transitioning to `'EXPIRED'` — this ensures the job is idempotent even if it runs multiple times or the server restarts."

### How does real-time stock update work?

> "Every reservation creation, cancellation, completion, and manual stock update emits a `stockUpdated` Socket.IO event to: (1) the specific product room, (2) the store room, and (3) a global broadcast. The React frontend's `SocketContext` listens and updates a `stockUpdates` map keyed by productId. `ProductCard` components apply this override via `useMemo`."

---

## Q&A: AI Engineering

### How is the AI grounded in real data?

> "I use Gemini function calling. Instead of asking Gemini to 'know' about products, I provide tool declarations with schema. When Gemini recognizes a search intent, it calls a tool like `search_products`. My backend executor runs a real MongoDB query and returns actual results. Gemini then formulates its response using those results — it cannot invent products that don't exist in the DB."

### What's the difference between keyword, semantic, and hybrid search?

> "Keyword search uses MongoDB's `$text` index against name, brand, and description fields — fast and precise for exact terms. Semantic search generates a 768-dim Gemini embedding for the query, then computes cosine similarity against stored product embeddings — better for intent-based queries like 'gift for someone who cooks.' Hybrid search runs both in parallel and merges results using Reciprocal Rank Fusion (RRF), which prevents either list from dominating by scoring `1/(k + rank)` per list."

### How did you implement conversation memory?

> "Each chat session creates or updates a `Conversation` document in MongoDB storing an array of `{role, content, timestamp}` messages. On each new message, I fetch the last 10 exchanges (20 messages) and format them as Gemini's `contents` array for multi-turn context. Anonymous sessions auto-expire after 24h via a MongoDB TTL index."

### How did you implement the ranking system?

> "I use a weighted linear combination of 5 signals: availability (35%), distance from user (20%), price discount percentage (15%), store rating (15%), and semantic relevance score (15%). This means in-stock nearby products always rank above out-of-stock ones regardless of other signals."

---

## Q&A: Security

### How is authentication implemented?

> "JWT tokens signed with `JWT_SECRET` from env. The `protect` middleware verifies the token, looks up the user in MongoDB (excluding password), and attaches it to `req.user`. In production, there's no hardcoded fallback secret — the middleware returns 500 if `JWT_SECRET` is unset."

### What security measures are in place?

> "Helmet for security headers. CORS restricted to `CLIENT_URL`. Global rate limiting (500 req/15min). Auth endpoint rate limiting (20 req/15min). AI endpoint rate limiting (20 req/min). bcryptjs for password hashing. Role-based authorization middleware. No secrets in env.example."

---

## Q&A: Architecture

### Why MongoDB over PostgreSQL?

> "Product data is semi-structured and varies by category. MongoDB's flexible schema handled this naturally. The geospatial `2dsphere` index on Store made proximity queries trivial. For inventory, MongoDB's atomic update operators (`$inc`, `$expr`) provided the concurrency safety I needed without transactions."

### How is Socket.IO integrated with the REST API?

> "The Socket.IO server shares the same HTTP server as Express. When REST API endpoints like `createReservation` or `updateStock` modify inventory, they call emit helpers (`emitStockUpdate`, `emitReservationEvent`) from `socketHandler.js`. Clients join rooms (`product:${id}`, `store:${id}`, `user:${id}`) to receive targeted updates."

---

## Demo Flow (5-minute walkthrough)

1. **Register** as a customer → register as a retailer in a separate tab
2. **Admin approves** the retailer's store (admin@shelfsense.com / Admin@123!)
3. **Retailer** creates a product with stock = 3
4. **Customer** opens product page — real-time stock badge shows "3 available"
5. **Customer reserves 2** → stock badge drops to "1 available" in both tabs simultaneously
6. **Retailer** updates stock via dashboard → customer tab updates live
7. **Click "AI Search"** in navbar → type "find me headphones under 5000"
8. AI calls `search_products` tool → returns real DB products
9. **Ask to compare prices** → AI calls `compare_product_prices` → shows comparison table
10. **Second message in same session** → AI remembers previous context (memory demo)
