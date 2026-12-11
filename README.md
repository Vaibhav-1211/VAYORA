# VAYORA — Event Ticket Booking App

A full-stack event ticket booking web application with seat reservation, countdown timers, and booking confirmation.

## Project Overview

VAYORA lets users:
- Browse upcoming events with real-time available seat counts
- View an interactive seat map and select multiple seats
- Reserve seats (held for 10 minutes via a countdown timer)
- Confirm their booking — seats marked permanently as booked in MongoDB
- See a confetti-animated booking success screen

Double-booking is prevented via **optimistic locking** — `updateMany` with a status filter, checking `modifiedCount` against requested count.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript (Vite + SWC) |
| UI | Shadcn/ui (manual) + Tailwind CSS v3 |
| Icons | lucide-react |
| HTTP | axios |
| State | React Hooks + Context |
| Routing | react-router-dom v6 |
| Backend | Node.js + Express.js + TypeScript |
| Database | MongoDB (Mongoose) |
| Auth | JWT (jsonwebtoken + bcryptjs) |

---

## Prerequisites

- **Node.js 18+** — https://nodejs.org
- **MongoDB** running locally on port `27017`
  - Install: https://www.mongodb.com/try/download/community
  - Or use **MongoDB Compass** which bundles the server
- **MongoDB Compass** (optional, for GUI inspection) — https://www.mongodb.com/products/compass

---

## Getting Started

### 1. Clone / open the repo

```bash
cd vayora
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env   # Edit if needed (defaults work for local Mongo)
npm run seed           # Upserts 25 events with seats (safe, preserves existing data)
npm run dev            # Starts backend on http://localhost:5001 (or PORT in .env)
```

### 3. Frontend (new terminal)

```bash
cd frontend
npm install
npm run dev            # Starts frontend on http://localhost:5173
```

Open http://localhost:5173 in your browser.

---

## API Reference

| Method | Path | Auth | Body | Response |
|---|---|---|---|---|
| POST | `/api/auth/register` | No | `{ name, email, password }` | `{ token, user }` |
| POST | `/api/auth/login` | No | `{ email, password }` | `{ token, user }` |
| GET | `/api/events` | No | Query: `search`, `category`, `city`, `page`, `limit`, `includePast` | Plain JSON array `EventWithAvailability[]` without `page`/`limit`; `{ events, total, page, limit, totalPages, hasMore }` with `page` or `limit` |
| GET | `/api/events/:id` | No | — | `Event + seats[]` |
| POST | `/api/reserve` | Yes | `{ eventId, seatNumbers[] }` | `{ reservationId, expiresAt, seatNumbers }` |
| POST | `/api/bookings` | Yes | `{ reservationId }` | `{ message, seatNumbers, eventId }` |
| GET | `/api/health` | No | — | `{ status: "ok" }` |

Auth endpoints return a JWT Bearer token. Protected routes require `Authorization: Bearer <token>` header.

- **`GET /api/events` response shape**: Returns a plain JSON array (`EventWithAvailability[]`) when called without `page` or `limit` (backward-compatible), and returns `{ events, total, page, limit, totalPages, hasMore }` when `page` or `limit` is passed.

---

## Seed Data

### Safe upsert (`npm run seed`)
Running `npm run seed` upserts **25 upcoming events** (the original 3 plus 22 fictional Indian events across Mumbai, Delhi, Bengaluru, Ahmedabad, Pune, Hyderabad, Chennai, Kolkata, Goa, and Jaipur) with varied capacities (`30`–`120` seats per event, rows `A`–`J` × `1`–`12`):
- **Idempotent & non-destructive**: matches existing events by `slug` or `name`, creates missing events/seats, and **never deletes** existing users, reservations, bookings, or seats. Safe to run multiple times.
- All seats start with `status: "available"`.

### Destructive reset (`npm run seed:reset`)
> ⚠️ **WARNING — DESTRUCTIVE**: Running `npm run seed:reset` permanently deletes **all** `Users`, `Reservations`, `Seats`, and `Events` in the target database and re-seeds the 25 events from scratch. Only use this in local development when you intentionally want a clean slate.

---

## Assumptions

- User identity is taken from the JWT `id` claim — no multi-device conflict handling
- Event `price` (in INR) is **display-only** on event cards and is not used to compute totals during seat reservation or booking confirmation
- Seats are generated at seed time; there is no admin UI to add seats dynamically
- Reservation TTL is **10 minutes**, enforced via:
  1. Backend validation on `POST /api/bookings` (`expiresAt < now → 400`)
  2. MongoDB TTL index on `Reservation.expiresAt` (auto-deletes expired docs, eventually releasing reserved seats)
- JWT is stored in `localStorage` (acceptable for this scope). Production improvement: use `HttpOnly` cookies

---

## Design Decisions

### Double Booking Prevention — Option A (default)

Used `updateMany` with `status: 'available'` filter and check `modifiedCount === seatNumbers.length`. If not equal, seats were already taken and we roll back. This works with a **standalone MongoDB instance** (no replica set required).

To switch to **Option B** (MongoDB multi-document transactions — requires replica set):
```typescript
const session = await mongoose.startSession();
await session.withTransaction(async () => {
  // seat updates + reservation create inside transaction
});
await session.endSession();
```

### EventDetail State Machine

```
SELECTING  →  (POST /reserve)  →  RESERVED  →  (POST /bookings)  →  BOOKED
                                      ↓
                               (timer expires)
                                      ↓
                              prompt to start over
```

### MongoDB TTL Index on Reservation

```typescript
ReservationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
```
MongoDB's background TTL thread runs every ~60 seconds and automatically removes expired reservations. However, seats are NOT automatically reverted by this process — they remain `reserved`. The 10-minute validation on `POST /api/bookings` is the enforcement point; seats will show as `reserved` in the UI until manually refreshed or the event is re-seeded.

For production, implement a scheduled job (or change stream) to revert `reserved → available` when the reservation document is deleted.
