# VAYORA — Event Ticket Booking Platform

A full-stack event discovery and seat-reservation web app built to prevent double bookings and recover abandoned seat holds safely across server restarts.

[![CI](https://github.com/Vaibhav-1211/VAYORA/actions/workflows/ci.yml/badge.svg)](https://github.com/Vaibhav-1211/VAYORA/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss&logoColor=white)

---

## Live Demo & Case Study

- **Web App:** [vayora-one.vercel.app](https://vayora-one.vercel.app)
- **API Health:** [vayora-backend.onrender.com/api/health](https://vayora-backend.onrender.com/api/health)
- **Case Study:** [vaibhav-kabira.vercel.app/projects/vayora](https://vaibhav-kabira.vercel.app/projects/vayora)

> **Note:** The backend runs on a free tier; the first request may take up to a minute to wake up.

### Demo Account

- **Email:** `demo@vayora.app`
- **Password:** `Demo@1234`

---

## Screenshots & Walkthrough

| Home & Search | Interactive Seat Map | Booking Confirmation |
|---|---|---|
| ![Home and Search](docs/screenshots/home.png) | ![Seat Selection](docs/screenshots/seats.png) | ![Booking Success](docs/screenshots/booking.png) |

> **Demo Video:** [Watch Double-Booking Prevention Demo (MP4)](docs/demos/vayora-double-booking-demo.mp4)
>
> **TODO:** Add `docs/screenshots/booking-flow.gif` (referenced previously, file not present in repo) or remove if the MP4 demo is sufficient.

---

## Features

- **Real-Time Event Search & Filters:** Debounced search (`350ms`) across event name, venue, city, category, and description, with URL query persistence (`?search=...&category=...`), category chips, `AbortController` stale-request cancellation, and `"Load more events"` pagination.
- **Interactive Seat Map:** Visual seat grid supporting varied capacities (`30`–`120` seats) with live `available`, `reserved`, and `booked` states, mobile horizontal scrolling, and dynamic price calculation (`price × selected seats`).
- **10-Minute Seat Hold & Countdown:** Seats are held for 10 minutes with a visual countdown timer; abandoned holds expire automatically and can be cancelled explicitly.
- **Atomic Booking Confirmation:** Confirms active holds into permanent `Booking` records storing `pricePerSeat` and `totalPrice`.
- **Production Security & Deployment Config:** `helmet`, strict `CORS_ORIGIN` allowlist, rate limiting on auth and reservation endpoints, fail-fast env validation, `render.yaml`, and `vercel.json` SPA rewrites.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite 8 (SWC), Tailwind CSS 3, React Router 7, Axios, Lucide Icons |
| Backend | Node.js, Express 4, TypeScript, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `express-rate-limit` |
| Database | MongoDB + Mongoose 8 (MongoDB Atlas in production) |
| Testing & CI | Vitest, Supertest, `mongodb-memory-server`, GitHub Actions |
| Hosting | Vercel (frontend), Render free web service (backend), MongoDB Atlas M0 (database) |

---

## Folder Structure

```text
VAYORA/
├── .github/workflows/ci.yml   # Backend build + tests, frontend build on push/PR
├── backend/
│   ├── .env.example
│   ├── src/
│   │   ├── app.ts             # Express app, middleware, route registration
│   │   ├── index.ts           # MongoDB connection & server entry point
│   │   ├── config/env.ts      # Fail-fast environment validation
│   │   ├── middleware/auth.ts # JWT auth middleware
│   │   ├── models/            # Event, Seat, Reservation, Booking, User schemas
│   │   ├── routes/            # auth, events, reserve, bookings routes
│   │   └── utils/             # Expired hold cleanup & seedData script
│   └── tests/booking.test.ts  # Integration & double-booking concurrency tests
├── frontend/
│   ├── .env.example
│   └── src/
│       ├── components/        # EventCard, SeatGrid, CountdownTimer, Navbar, etc.
│       ├── context/           # AuthContext
│       ├── lib/               # Axios API client & helpers
│       └── pages/             # EventList, EventDetail, BookingSuccess, Login, Register
├── docs/
│   ├── ARCHITECTURE.md
│   ├── CASE_STUDY.md
│   ├── DEPLOYMENT.md
│   ├── demos/                 # Double-booking prevention demo MP4
│   └── screenshots/           # home.png, event.png, seats.png, booking.png
└── render.yaml                # Render web service blueprint
```

---

## Architecture & Double-Booking Prevention

```mermaid
flowchart LR
  User["Browser (React + Vite)"] -->|"HTTPS / JSON + JWT"| API["Express API (Render)"]
  API -->|"Mongoose ODM"| DB[("MongoDB Atlas")]
  API -->|"Helmet + CORS + Rate Limit"| Auth["Auth & Booking Routes"]
  Auth --> DB
```

- **Atomic Seat Holds (`backend/src/routes/reserve.ts`):** Each request generates a unique `reservationId` and runs a single conditional `Seat.updateMany` matching only `status: 'available'` (or expired `holdExpiresAt < now`). Only the winning request achieves `modifiedCount === seatNumbers.length` (`201 Created`); concurrent attempts receive `409 Conflict`, and partial-failure rollback clears only seats stamped with the failed attempt's `reservationId`.
- **Restart-Safe Hold Expiry:** Holds never rely on in-memory `setTimeout` timers. Each reserved `Seat` stores `holdExpiresAt`, `Reservation` defines a MongoDB TTL index (`expireAfterSeconds: 0`), and read/reserve routes release expired holds on demand.
- **Automated Concurrency Test (`backend/tests/booking.test.ts`):** Fires two simultaneous `POST /api/reserve` requests for the same seat via `Promise.all` + Supertest against `mongodb-memory-server` and asserts `[201, 409]` with exactly `1` reservation created.
- **Single-Query Availability Counts:** `GET /api/events` uses a single MongoDB `$group` aggregation across returned event IDs and escapes regex metacharacters to prevent ReDoS.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/CASE_STUDY.md](docs/CASE_STUDY.md) for data models and sequence diagrams.

---

## Local Setup

### Prerequisites

- Node.js 20+
- MongoDB running locally on `27017` (or a MongoDB Atlas connection string)

### 1. Clone

```bash
git clone https://github.com/Vaibhav-1211/VAYORA.git
cd VAYORA
```

### 2. Backend

```bash
cd backend
npm ci
cp .env.example .env   # Configure PORT, MONGO_URI, JWT_SECRET, CORS_ORIGIN, NODE_ENV
npm run seed           # Idempotent upsert: 25 upcoming events + demo@vayora.app user
npm run dev            # Starts API on http://localhost:5001
```

### 3. Frontend (new terminal)

```bash
cd frontend
npm ci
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
| `VITE_API_URL` | Prod only | Backend API URL (e.g. `https://vayora-backend.onrender.com/api`); defaults to `http://localhost:5001/api` in `vite` dev mode |

---

## Seed & Tests

- **`npm run seed`** (in `backend/`): Safe, idempotent upsert creating/updating 25 upcoming events (`30`–`120` seats each) and the demo user (`demo@vayora.app` / `Demo@1234`) without deleting existing data.
- **`npm run seed:reset`** (in `backend/`): **Destructive** — wipes `Users`, `Reservations`, `Bookings`, `Seats`, and `Events` before re-seeding.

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
| `GET` | `/api/events` | No | Query: `search`, `category`, `city`, `page`, `limit`, `includePast` |
| `GET` | `/api/events/:id` | No | Releases expired holds and returns event details + `seats[]` |
| `POST` | `/api/reserve` | Yes | Atomically holds seats for 10 minutes |
| `DELETE` | `/api/reserve/:reservationId` | Yes | Cancels an active hold and releases its seats |
| `POST` | `/api/bookings` | Yes | Atomically confirms hold, marks seats `booked`, stores `Booking` |
| `GET` | `/api/health` | No | Returns `{ status, db, uptime }` |

---

## Deployment

Step-by-step instructions for MongoDB Atlas, Render, and Vercel are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Author

**Vaibhav Kabira** — Full-Stack Developer

- Portfolio: [vaibhav-kabira.vercel.app](https://vaibhav-kabira.vercel.app)
- Case Study: [vaibhav-kabira.vercel.app/projects/vayora](https://vaibhav-kabira.vercel.app/projects/vayora)
- LinkedIn: [linkedin.com/in/vaibhav-kabira-7a62a018a](https://www.linkedin.com/in/vaibhav-kabira-7a62a018a/)
- Upwork: [upwork.com/freelancers/~01c35bf743ba4fbc4c](https://www.upwork.com/freelancers/~01c35bf743ba4fbc4c)
- Email: [vaibhavkabira12@gmail.com](mailto:vaibhavkabira12@gmail.com)
