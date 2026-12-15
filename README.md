# VAYORA — Event Ticket Booking Platform

A full-stack event discovery and seat-reservation web app built to prevent double bookings and recover abandoned seat holds safely across server restarts.

[![CI](https://github.com/Vaibhav-1211/vyora/actions/workflows/ci.yml/badge.svg)](https://github.com/Vaibhav-1211/vyora/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss&logoColor=white)

---

## Live Demo

- **Web App**: `[Live Demo URL — Vercel](https://vayora-one.vercel.app)`
- **API Health**: `[API Health URL — Render](https://vayora-backend.onrender.com/api/health)`

> **Note:** Backend runs on a free tier; the first load may take up to a minute.

### Demo Account

- **Email:** `demo@vayora.app`
- **Password:** `Demo@1234`

---

## Screenshots & Walkthrough

<!-- > Add local captures under `docs/screenshots/` before publishing. -->

| Home & Search | Interactive Seat Map | Booking Confirmation |
|---|---|---|
| ![Home and Search](docs/screenshots/home.png) | ![Seat Selection](docs/screenshots/seats.png) | ![Booking Success](docs/screenshots/booking.png) |



![Booking Flow Walkthrough](docs/screenshots/booking-flow.gif)

---

## Features

- **Real-Time Event Search & Filters**: Debounced search (`350ms`) across event name, venue, city, category, and description, with URL query persistence (`?search=...&category=...`), category chips, `AbortController` stale-request cancellation, and `"Load more events"` pagination.
- **Interactive Seat Map**: Visual seat grid supporting varied capacities (`30`–`120` seats) with live `available`, `reserved`, and `booked` states, mobile horizontal scrolling, and dynamic price calculation (`price × selected seats`).
- **10-Minute Seat Hold & Countdown**: Seats are held for 10 minutes with a visual countdown timer; abandoned holds expire automatically and can be cancelled explicitly.
- **Atomic Booking Confirmation**: Confirms active holds into permanent `Booking` records storing `pricePerSeat` and `totalPrice`.
- **Production Security & Deployment Config**: `helmet`, strict `CORS_ORIGIN` allowlist, rate limiting on auth and reservation endpoints, fail-fast env validation, `render.yaml`, and `vercel.json` SPA rewrites.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite (SWC), Tailwind CSS, React Router, Axios, Lucide Icons |
| Backend | Node.js, Express, TypeScript, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `express-rate-limit` |
| Database | MongoDB + Mongoose (MongoDB Atlas in production) |
| Testing & CI | Vitest, Supertest, `mongodb-memory-server`, GitHub Actions |
| Hosting | Vercel (frontend), Render free web service (backend), MongoDB Atlas M0 (database) |

---

## Double-Booking Race Demo & Concurrency Test

> **Live Demo Video:** [Watch Double-Booking Prevention Demo (MP4)](docs/demos/vayora-double-booking-demo.mp4)

### The Race Condition
If two users select the exact same available seat and submit `POST /api/reserve` at the same instant, a naive read-then-write check allows both requests to see `"available"` and create conflicting reservations.

### Atomic MongoDB Protection
1. **Conditional `Seat.updateMany` (`backend/src/routes/reserve.ts`)**: Each request pre-generates a unique `reservationId` and runs a single atomic `Seat.updateMany` matching only `status: 'available'` (or expired `holdExpiresAt < now`), stamping `status: 'reserved'`, `holdExpiresAt` (+10 minutes), and `reservationId`.
2. **Deterministic Outcome & Isolated Rollback**: MongoDB serializes document writes atomically—only the winning request sees `modifiedCount === seatNumbers.length` (**`201 Created`**), while the concurrent loser gets **`409 Conflict`** (`"Some seats are no longer available"`). On partial multi-seat failure, rollback only clears seats stamped with the failed attempt's `reservationId`, so overlapping holds are never overwritten.

### Automated Concurrency Test
`backend/tests/booking.test.ts` fires two parallel `POST /api/reserve` requests for the same seat via `Promise.all` + Supertest against `mongodb-memory-server` and asserts:
- Response statuses resolve to `[201, 409]`
- Exactly `1` `Reservation` document exists in MongoDB

---

## Engineering Highlights

- **Double-Booking Prevention**: `POST /api/reserve` uses an atomic conditional `Seat.updateMany` stamped with a unique `reservationId` per request. If only part of a multi-seat selection is available, rollback targets only seats stamped with that attempt's `reservationId`, preventing concurrent holds from overwriting each other on standalone MongoDB without requiring a replica set.
- **Restart-Safe Seat-Hold Expiry**: Free-tier containers can sleep or restart anytime, so holds never rely on in-memory `setTimeout` timers. Each reserved `Seat` stores `holdExpiresAt`, `Reservation` has a MongoDB TTL index (`expireAfterSeconds: 0`), and read/reserve routes release expired holds before computing availability or claiming seats.
- **Escaped-Regex Search & Pagination**: `GET /api/events` escapes regex metacharacters and caps query length to prevent ReDoS, filters upcoming events sorted by `dateTime`, and preserves backward compatibility by returning a plain array when `page`/`limit` are omitted and `{ events, total, page, limit, totalPages, hasMore }` when provided.
- **Single-Query Seat Aggregation**: Event list availability counts use one MongoDB `$group` aggregation across returned event IDs instead of per-event `countDocuments` queries.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for data models and sequence diagrams, and [docs/CASE_STUDY.md](docs/CASE_STUDY.md) for a concise project overview.

---

## Architecture

```mermaid
flowchart LR
  User["Browser (React + Vite)"] -->|"HTTPS / JSON + JWT"| API["Express API (Render)"]
  API -->|"Mongoose ODM"| DB[("MongoDB Atlas")]
  API -->|"Helmet + CORS + Rate Limit"| Auth["Auth & Booking Routes"]
  Auth --> DB
```

---

## Local Setup

### Prerequisites
- Node.js 20+
- MongoDB running locally on `27017` (or a MongoDB Atlas connection string)

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env   # Configure PORT, MONGO_URI, JWT_SECRET, CORS_ORIGIN, NODE_ENV
npm run seed           # Idempotent upsert: 25 upcoming events + demo@vayora.app user
npm run dev            # Starts API on http://localhost:5001
```

### 2. Frontend (new terminal)

```bash
cd frontend
npm install
cp .env.example .env   # Optional locally; defaults to http://localhost:5001/api in dev
npm run dev            # Starts Vite dev server on http://localhost:5173
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `PORT` | Yes | Port to listen on (`5001` locally; injected automatically by Render) |
| `MONGO_URI` | Yes | MongoDB connection URI |
| `JWT_SECRET` | Yes | Secret key used to sign/verify JWT tokens |
| `CORS_ORIGIN` | Yes | Comma-separated allowed frontend origins (e.g. `http://localhost:5173`) |
| `NODE_ENV` | Yes | `development`, `production`, or `test` |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Prod only | Backend API URL (e.g. `https://vayora-api.onrender.com/api`); falls back to `http://localhost:5001/api` in `vite` dev mode only |

---

## Seed & Tests

### Seeding
- **`npm run seed`** (in `backend/`): Safe, idempotent upsert. Creates/updates 25 upcoming events (with `30`–`120` seats each) and the demo user (`demo@vayora.app` / `Demo@1234`) **without** deleting existing users, bookings, or seats.
- **`npm run seed:reset`** (in `backend/`): **Destructive** — wipes `Users`, `Reservations`, `Bookings`, `Seats`, and `Events` before re-seeding from scratch.

### Tests & Builds

```bash
# Backend TypeScript build + Vitest integration tests (in-memory MongoDB)
cd backend && npm run build && npm test

# Frontend TypeScript check + Vite production build
cd frontend && npm run build
```

---

## API Summary

| Method | Path | Auth | Notes |
|---|---|---|---|
| `POST` | `/api/auth/register` | No | Creates user, returns `{ token, user }` |
| `POST` | `/api/auth/login` | No | Authenticates user, returns `{ token, user }` |
| `GET` | `/api/events` | No | Query: `search`, `category`, `city`, `page`, `limit`, `includePast`. Returns plain array `EventWithAvailability[]` without `page`/`limit`, or `{ events, total, page, limit, totalPages, hasMore }` with them |
| `GET` | `/api/events/:id` | No | Releases expired holds and returns event details + `seats[]` |
| `POST` | `/api/reserve` | Yes | Atomically holds seats for 10 minutes; returns `{ reservationId, expiresAt, seatNumbers, pricePerSeat, totalPrice }` |
| `DELETE` | `/api/reserve/:reservationId` | Yes | Cancels an active hold and releases its seats |
| `POST` | `/api/bookings` | Yes | Atomically confirms hold, marks seats `booked`, stores `Booking` with `totalPrice` |
| `GET` | `/api/health` | No | Returns `{ status, db, uptime }` |

---

## Deployment

Full step-by-step instructions for MongoDB Atlas, Render, and Vercel are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Author

**Built by Vaibhav Kabira — Full-Stack Developer (React, Django, Node.js)**

- Portfolio: `https://vaibhav-kabira.vercel.app/`
- LinkedIn: `https://www.linkedin.com/in/vaibhav-kabira-7a62a018a/`
- Upwork: `https://www.upwork.com/freelancers/~01c35bf743ba4fbc4c?mp_source=share`
- Email: [vaibhavkabira12@gmail.com](mailto:vaibhavkabira12@gmail.com)
