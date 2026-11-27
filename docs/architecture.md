# ShelfSense - Project Architecture & Foundation (Phase 1)

## Overview
ShelfSense is a real-time multi-store product availability and reservation platform designed to bridge local offline inventory with online customers.

## Technology Stack
- **Frontend**: React 18, Vite, React Router DOM, Axios, Socket.IO Client, Framer Motion, React Icons, React Hot Toast, Vanilla CSS Design System.
- **Backend**: Node.js, Express.js, Socket.IO, Mongoose, JWT, Bcrypt, Helmet, Express Rate Limit, Multer.
- **Database**: MongoDB (Atlas or Local instance).

## Folder Structure
```
shelfsense/
├── client/              # React + Vite Single Page Application
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/     # Auth & Socket contexts
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/       # Route pages
│   │   ├── routes/
│   │   ├── services/    # Axios API client
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── .env.example
├── server/              # Node.js + Express REST & WebSocket API
│   ├── config/          # DB connection
│   ├── controllers/     # API logic handlers
│   ├── middleware/      # Auth & Error middlewares
│   ├── models/          # Mongoose Schemas
│   ├── routes/          # Express route definitions
│   ├── services/        # Background cleanup services
│   ├── sockets/         # Socket.IO event handlers
│   ├── uploads/         # Static uploads directory
│   ├── utils/           # Helper utilities
│   ├── app.js
│   ├── server.js
│   └── .env.example
├── docs/                # Project documentation
├── package.json         # Root scripts (concurrently runner)
└── README.md
```

## API Endpoints Summary
- `GET /api/health`: Health check (`{"success": true, "message": "ShelfSense API is running"}`)
- Auth: `/api/auth/register`, `/api/auth/login`, `/api/auth/me`
- Products: `/api/products` (CRUD & Live Stock)
- Stores: `/api/stores` (Store Directory & Radius search)
- Reservations: `/api/reservations` (Hold & Pickup Verification)
- Categories: `/api/categories`
- Admin: `/api/admin` (Store Approvals & Analytics)
