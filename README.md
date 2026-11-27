# 🛒 ShelfSense

### Find It Before You Go.

A **real-time multi-store product availability and reservation platform** that lets customers discover, compare, and reserve products at nearby physical retail stores — before making the trip.

[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)](https://mongodb.com/atlas)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?logo=socket.io)](https://socket.io)
[![Gemini](https://img.shields.io/badge/Gemini-1.5_Flash-4285F4?logo=google&logoColor=white)](https://aistudio.google.com)

---

## Problem Statement

Customers waste time driving to stores only to find items out of stock. Retailers lose sales because customers have no way to check real-time inventory without visiting. ShelfSense solves both problems with live stock visibility, smart reservations, and AI-powered product discovery.

---

## Features

### ✅ Implemented and Verified

| Feature | Description |
|---------|-------------|
| **User Authentication** | JWT + bcrypt, role-based (Customer / Retailer / Admin) |
| **Store Management** | Retailer store registration, Admin approval workflow |
| **Product Catalog** | Full CRUD with categories, brands, images, SKU |
| **Real-Time Inventory** | Socket.IO broadcasts stock changes instantly to all sessions |
| **Atomic Reservations** | 30-minute hold — no overselling via MongoDB atomic `findOneAndUpdate` |
| **Auto-Expiry** | Background cleanup restores stock exactly once using idempotent status transitions |
| **Multi-Store Search** | Filter by keyword, category, brand, price, distance, availability |
| **Geospatial Discovery** | Haversine distance from user location to store |
| **Wishlist & Reviews** | Customer wishlist and product rating system |
| **Notifications** | In-app real-time notifications for reservations |
| **Admin Dashboard** | User management, store approval/rejection/suspension |
| **🤖 AI Shopping Assistant** | Gemini-powered chat with DB-grounded tool calling |
| **🔍 Hybrid Search** | Keyword + semantic (cosine similarity) + RRF fusion |
| **🧠 Multi-Turn Memory** | Conversation history persisted in MongoDB |
| **📊 Product Ranking** | Multi-signal ranking: availability, distance, price, rating |
| **📈 Evaluation Framework** | 50 test cases across keyword, semantic, safety, multi-turn categories |

### ⚠️ Partial / Planned

| Feature | Status |
|---------|--------|
| Email verification (nodemailer) | Installed, not wired |
| Jest/Vitest unit tests | Not configured |
| Playwright E2E tests | Not implemented |
| Docker / CI/CD | Docs written, not configured |
| MongoDB Atlas Vector Search | Using client-side cosine similarity instead |

---

## Technology Stack

### Frontend
- **React 18** + **Vite 5**
- **React Router DOM 6** — client-side routing
- **Framer Motion** — animations
- **Socket.IO Client** — real-time updates
- **Leaflet / React-Leaflet** — interactive store maps
- **Axios** — HTTP client
- **react-hot-toast** — notifications
- **react-icons** — icon library

### Backend
- **Node.js 18** + **Express 4**
- **MongoDB** + **Mongoose 8** — database and ODM
- **Socket.IO 4** — WebSocket real-time communication
- **JSON Web Tokens** — stateless authentication
- **bcryptjs** — password hashing
- **Helmet** — security headers
- **express-rate-limit** — rate limiting
- **Morgan** — HTTP request logging
- **Multer** — file uploads

### AI / ML
- **Google Gemini 1.5 Flash** — text generation and function calling
- **Gemini text-embedding-004** — 768-dim product embeddings
- **Reciprocal Rank Fusion (RRF)** — hybrid search result merging
- **Multi-signal ranking** — availability + distance + discount + rating + relevance

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     React Frontend (Vite)                    │
│  Pages: Home, Products, Stores, Customer/Retailer/Admin     │
│  AI: AIShoppingAssistant, AIProductCard, ProductComparison  │
│  State: AuthContext, SocketContext                           │
└───────────────────┬─────────────────────────────────────────┘
                    │ HTTP REST + WebSocket
                    ▼
┌─────────────────────────────────────────────────────────────┐
│                  Express API Server (Node.js)               │
│  Routes: auth, products, stores, reservations, ai, ...      │
│  Middleware: JWT protect, role authorize, rate limit         │
│  Real-time: Socket.IO (product, store, user rooms)          │
└───────────────────┬─────────────────────────────────────────┘
                    │ Mongoose ODM
                    ▼
┌─────────────────────────────────────────────────────────────┐
│                    MongoDB Atlas                             │
│  Collections: users, products, stores, reservations,        │
│               categories, reviews, wishlist,                 │
│               notifications, conversations                   │
│  Indexes: 2dsphere (geo), text (search), TTL (expiry)       │
└─────────────────────────────────────────────────────────────┘
```

## AI Architecture

```
User Message ──▶ agentService ──▶ Gemini 1.5 Flash (tool declarations)
                                        │
                    ┌───────────────────┘
                    │  functionCalls
                    ▼
           toolRegistry.executeToolCall()
                    │
         ┌──────────┴──────────────────┐
         │  Real MongoDB queries        │
         │  search_products             │
         │  get_product_details         │
         │  find_stores_near_location   │
         │  compare_product_prices      │
         │  get_categories              │
         └──────────┬──────────────────┘
                    │ DB results
                    ▼
           Gemini (tool results) ──▶ Grounded response
                    │
                    ▼
         Hybrid Retrieval (fallback)
         Keyword ($text) + Semantic (cosine) + RRF
                    │
                    ▼
         Ranking: availability × 0.35 + distance × 0.20
                + discount × 0.15 + rating × 0.15
                + relevance × 0.15
                    │
                    ▼
         { text, products[], toolsUsed[], conversationId }
```

---

## Database Design

### Key Collections

| Collection | Purpose | Key Indexes |
|------------|---------|-------------|
| `users` | Authentication + roles | `email (unique)` |
| `products` | Product catalog | `text (name, brand, desc)`, `store`, `category` |
| `stores` | Retailer stores | `location (2dsphere)`, `text (name, city)` |
| `reservations` | 30-min holds | `customer`, `status`, `expiresAt` |
| `categories` | Product categories | `slug (unique)` |
| `conversations` | AI chat history | `user`, `lastActiveAt (TTL 24h)` |

### Inventory Consistency

```
availableStock = stockQuantity - reservedQuantity  (virtual field)

Reserve:  findOneAndUpdate({ $expr: avail >= qty }, { $inc: reservedQty })  ← ATOMIC
Expire:   findOneAndUpdate({ status: 'ACTIVE' }, { status: 'EXPIRED' })     ← IDEMPOTENT  
Complete: findOneAndUpdate({ status: 'ACTIVE' }, { status: 'COMPLETED' })   ← IDEMPOTENT
```

---

## Installation

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (free tier)
- Google AI Studio API key (free): https://aistudio.google.com/app/apikey

### 1. Clone the repository

```bash
git clone https://github.com/Praveen1519/ShelfSense.git
cd ShelfSense
```

### 2. Install dependencies

```bash
# Backend
cd server && npm install

# Frontend
cd ../client && npm install
```

### 3. Configure environment variables

```bash
# Backend
cp server/.env.example server/.env
# Edit server/.env with your MongoDB URI, JWT secret, and Gemini API key

# Frontend
cp client/.env.example client/.env
# Edit client/.env — values should match your backend port
```

### 4. Seed the database (optional)

```bash
cd server && node seed.js
```

### 5. Start the application

```bash
# Terminal 1 — Backend
cd server && npm run dev
# API running at http://localhost:5001

# Terminal 2 — Frontend
cd client && npm run dev
# App running at http://localhost:5173
```

### 6. Enable AI features (optional but recommended)

After seeding, generate product embeddings for semantic search:

```bash
cd server
node -e "
require('dotenv').config();
const connectDB = require('./config/db');
connectDB().then(async () => {
  const { embedAllProducts } = require('./services/ai/embeddingService');
  const result = await embedAllProducts();
  console.log('Done:', result);
  process.exit(0);
});
"
```

---

## Environment Variables

### `server/.env`

```env
PORT=5001
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/shelfsense
JWT_SECRET=<strong-random-secret-32-chars-minimum>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# AI — required for AI Shopping Assistant
GEMINI_API_KEY=<your-key-from-aistudio.google.com>
```

### `client/.env`

```env
VITE_API_URL=http://localhost:5001/api
VITE_SOCKET_URL=http://localhost:5001
```

---

## API Documentation

### Authentication

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Public | Register customer or retailer |
| POST | `/api/auth/login` | Public | Login and receive JWT |
| GET | `/api/auth/me` | Private | Get current user profile |
| PUT | `/api/auth/profile` | Private | Update profile |
| PUT | `/api/auth/change-password` | Private | Change password |

### Products

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/products` | Public | Search/filter products (keyword, price, category, geo) |
| GET | `/api/products/:id` | Public | Product detail + other store listings |
| POST | `/api/products` | Retailer/Admin | Create product |
| PUT | `/api/products/:id` | Retailer/Admin | Update product |
| PATCH | `/api/products/:id/stock` | Retailer/Admin | Real-time stock update |
| DELETE | `/api/products/:id` | Retailer/Admin | Remove product |

### Reservations

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/reservations` | Customer | Reserve product (30-min hold) |
| GET | `/api/reservations` | Private | List own reservations |
| PATCH | `/api/reservations/:id/cancel` | Customer/Retailer/Admin | Cancel reservation |
| PATCH | `/api/reservations/:id/complete` | Retailer/Admin | Mark collected |

### AI

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/ai/chat` | Public | AI shopping assistant (tool calling + hybrid search) |
| POST | `/api/ai/search` | Public | Direct hybrid semantic search |
| GET | `/api/ai/conversation/:id` | Public | Load conversation history |
| DELETE | `/api/ai/conversation/:id` | Public | Clear conversation |

### Health Check

```
GET /api/health
→ { "success": true, "database": "connected" }
```

---

## Real-Time Events (Socket.IO)

| Event (server→client) | Trigger | Payload |
|----------------------|---------|---------|
| `stockUpdated` | Any inventory change | Product object with `availableStock` |
| `globalStockUpdated` | Same (global broadcast) | Product object |
| `reservationCreated` | New reservation | Reservation object |
| `reservationCancelled` | Cancellation | Reservation object |
| `reservationExpired` | Auto-expiry | Reservation object |
| `reservationCompleted` | Retailer marks collected | Reservation object |

---

## AI Evaluation

### Methodology

Evaluation covers 4 dimensions:

| Dimension | Test Cases | Metric |
|-----------|------------|--------|
| Keyword Search | 10 | Result count, brand match, latency |
| Semantic Search | 10 | Result relevance, intent match |
| Hybrid Search | 5 | Mode used (hybrid vs keyword) |
| AI Agent | 5 | Tool accuracy, groundedness, safety |
| Edge Cases | 3 | Error handling |
| Multi-turn | 4 | Context retention |

### Running Evaluations

```bash
# Install Python deps
cd evaluation && pip install -r requirements.txt

# Search quality
python scripts/evaluate_search.py --api http://localhost:5001

# Agent quality (requires GEMINI_API_KEY)
python scripts/evaluate_agent.py --api http://localhost:5001
```

> **Note:** Actual evaluation results require a running backend with seeded data and a valid `GEMINI_API_KEY`. Results vary by MongoDB Atlas data.

---

## Security

- JWT authentication with configurable expiry
- bcryptjs password hashing (10 salt rounds)
- Helmet.js security headers
- CORS restricted to `CLIENT_URL` only
- Rate limiting: 500/15min global, 20/15min auth, 20/1min AI
- No secrets in `.env.example` or committed files
- Production: JWT_SECRET must be set — no hardcoded fallback

---

## Known Limitations

1. **Semantic search** requires pre-computed embeddings (run `embedAllProducts()` once)
2. **Rate limit store** is in-memory — does not persist across PM2 worker restarts
3. **Manual stock updates** use `save()` without optimistic locking (suitable for low-traffic stores)
4. **No email verification** — nodemailer installed but not configured
5. **No unit/E2E tests** — evaluation framework is Python-based, not Jest/Playwright
6. **MongoDB Atlas free tier** has 512 MB storage limit

---

## Future Improvements

- [ ] MongoDB Atlas Vector Search (replace client-side cosine similarity)
- [ ] Response streaming from Gemini
- [ ] Email verification via nodemailer
- [ ] Jest unit tests for controllers and services
- [ ] Playwright E2E test suite
- [ ] Docker + Docker Compose configuration
- [ ] GitHub Actions CI/CD pipeline
- [ ] Redis for rate-limit store and Socket.IO adapter (multi-instance)
- [ ] Push notifications (PWA)
- [ ] Payment gateway integration

---

## Author

**Praveen Kumar**  
GitHub: [@Praveen1519](https://github.com/Praveen1519)  
Repository: [github.com/Praveen1519/ShelfSense](https://github.com/Praveen1519/ShelfSense)

---

## License

MIT
