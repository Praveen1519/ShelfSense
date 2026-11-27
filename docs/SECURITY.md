# ShelfSense — Security Overview

## Authentication

- **JWT tokens** signed with `JWT_SECRET` (required env variable, no hardcoded fallback in production)
- **bcryptjs** for password hashing (salt rounds: 10)
- Token stored in `localStorage` on client, sent as `Authorization: Bearer <token>`
- `protect` middleware verifies token and attaches `req.user` from DB (live lookup — deleted users are rejected)

## Authorization

Role-based access via `authorizeRoles(...roles)` middleware:
- `CUSTOMER`: can create/cancel own reservations, wishlist, reviews
- `RETAILER`: can manage own store, products, inventory; see own store's reservations
- `ADMIN`: full access to all users, stores, reservations

## Rate Limiting

| Endpoint | Limit | Window |
|----------|-------|--------|
| All `/api/*` routes | 500 req | 15 min |
| `/api/auth/login` | 20 req | 15 min |
| `/api/auth/register` | 20 req | 15 min |
| `/api/ai/*` routes | 20 req | 1 min |

## Security Headers

Helmet.js configured with:
- `X-XSS-Protection`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN`
- `Strict-Transport-Security` (HTTPS)
- `Content-Security-Policy` (default helmet config)
- `crossOriginResourcePolicy: cross-origin` (for image serving from `/uploads`)

## CORS

Restricted to `process.env.CLIENT_URL` only. No wildcard `*` allowed.

## Known Security Gaps

| Issue | Severity | Fix |
|-------|----------|-----|
| `express-validator` installed but routes don't use it | Medium | Add `body()` validators to all mutation routes |
| JWT default fallback in auth middleware (dev only) | Low | Already blocked in production (`NODE_ENV` check) |
| Uploaded files not virus-scanned | Medium | Add ClamAV or cloud scanning for production |
| No CSRF protection (stateless JWT, so low risk) | Low | Acceptable for SPA + JWT pattern |
| Rate limiter in-memory (doesn't share across PM2 workers) | Medium | Use Redis store for `express-rate-limit` in production |

## Secrets Management

- Never committed: `server/.env`, `client/.env`
- Both are listed in `.gitignore`
- `.env.example` files show variable names only, never values
- `GEMINI_API_KEY` restricted to AI routes only via per-route middleware
