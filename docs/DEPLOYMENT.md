# ShelfSense — Deployment Guide

## Prerequisites

- Node.js 18+
- MongoDB Atlas account (free tier works)
- Google AI Studio API key (free): https://aistudio.google.com/app/apikey

## Local Development

```bash
# 1. Install dependencies
cd server && npm install
cd ../client && npm install

# 2. Configure environment
cp server/.env.example server/.env
# Edit server/.env with your MONGODB_URI, JWT_SECRET, GEMINI_API_KEY

cp client/.env.example client/.env
# Edit client/.env — VITE_API_URL and VITE_SOCKET_URL

# 3. Seed database (optional)
cd server && node seed.js

# 4. Start backend
cd server && npm run dev      # http://localhost:5001

# 5. Start frontend
cd client && npm run dev      # http://localhost:5173
```

## Environment Variables

### server/.env

```env
PORT=5001
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/shelfsense
JWT_SECRET=<strong-random-secret-min-32-chars>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=<your-gemini-api-key>
```

### client/.env

```env
VITE_API_URL=http://localhost:5001/api
VITE_SOCKET_URL=http://localhost:5001
```

## Production Build

```bash
# Build frontend
cd client && npm run build
# Output: client/dist/ — serve via nginx or any static host

# Backend — use PM2
npm install -g pm2
cd server && pm2 start server.js --name shelfsense-api
```

## MongoDB Atlas Setup

1. Create a free cluster at https://cloud.mongodb.com
2. Create a database user with read/write access
3. Whitelist your IP (or 0.0.0.0/0 for development)
4. Get connection string → paste into `MONGODB_URI`
5. Create these indexes for optimal performance:
   - `Product`: `{ name: 'text', brand: 'text', description: 'text' }` (text search)
   - `Store`: `{ location: '2dsphere' }` (geo queries)
   - `Reservation`: `{ status: 1, expiresAt: 1 }` (cleanup job)

## AI Setup

1. Go to https://aistudio.google.com/app/apikey
2. Create a new API key (free tier: 60 req/min for Gemini Flash)
3. Add to `server/.env` as `GEMINI_API_KEY`
4. After seeding products, run embedding generation:

```js
// In Node REPL or a one-time script:
const { embedAllProducts } = require('./server/services/ai/embeddingService');
await embedAllProducts();  // ~1-2 min for 50 products
```

## Security Checklist

- [ ] `JWT_SECRET` is at least 32 random characters
- [ ] `JWT_SECRET` is different in dev and production
- [ ] `MONGODB_URI` does not use admin credentials
- [ ] `GEMINI_API_KEY` is never committed to git
- [ ] `.env` is in `.gitignore`
- [ ] `CLIENT_URL` is set to your production domain (not `*`)
- [ ] Rate limits are configured for production traffic
- [ ] MongoDB Atlas network access is restricted to your server IP

## Health Check

```bash
curl http://localhost:5001/api/health
# {"success":true,"message":"ShelfSense API is running","database":"connected"}
```
