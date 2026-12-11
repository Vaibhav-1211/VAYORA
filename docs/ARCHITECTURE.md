# VAYORA Architecture

This document covers VAYORA's data model, reservation and booking lifecycle, and the key engineering trade-offs made for correctness on single-instance free-tier infrastructure.

---

## Data Model

```mermaid
erDiagram
  USER ||--o{ RESERVATION : "holds"
  USER ||--o{ BOOKING : "owns"
  EVENT ||--o{ SEAT : "contains"
  EVENT ||--o{ RESERVATION : "targeted by"
  EVENT ||--o{ BOOKING : "booked for"
  RESERVATION ||--o| BOOKING : "confirmed into"

  USER {
    ObjectId _id
    string name
    string email
    string password
  }
  EVENT {
    ObjectId _id
    string name
    string slug
    string category
    string city
    number price
    Date dateTime
    string venue
    number totalSeats
  }
  SEAT {
    ObjectId _id
    ObjectId eventId
    string seatNumber
    string status
    Date holdExpiresAt
    ObjectId reservationId
  }
  RESERVATION {
    ObjectId _id
    ObjectId userId
    ObjectId eventId
    string[] seatNumbers
    Date expiresAt
  }
  BOOKING {
    ObjectId _id
    ObjectId userId
    ObjectId eventId
    ObjectId reservationId
    string[] seatNumbers
    number pricePerSeat
    number totalPrice
    Date confirmedAt
  }
```

---

## Booking & Seat-Hold Flow

```mermaid
sequenceDiagram
  autonumber
  actor Client
  participant API as Express API
  participant DB as MongoDB

  Client->>API: POST /api/reserve (eventId, seatNumbers)
  API->>DB: Release seats where status='reserved' & holdExpiresAt < now
  API->>DB: Atomic updateMany (available OR expired hold) -> stamp reservationId & holdExpiresAt (+10m)
  alt modifiedCount == seatNumbers.length
    API->>DB: Create Reservation (expiresAt +10m)
    API-->>Client: 201 Created (reservationId, expiresAt, totalPrice)
  else partial or zero seats claimed
    API->>DB: Roll back only seats stamped with this reservationId
    API-->>Client: 409 Conflict (takenSeats)
  end

  alt User confirms within 10 minutes
    Client->>API: POST /api/bookings (reservationId)
    API->>DB: findOneAndDelete Reservation (expiresAt >= now)
    API->>DB: updateMany Seats (reserved & matching reservationId -> booked)
    API->>DB: Create Booking (pricePerSeat, totalPrice)
    API-->>Client: 200 OK (bookingId, seatNumbers, totalPrice)
  else Hold expires or server restarts
    Note over API,DB: No in-memory timers; MongoDB TTL cleans Reservation and holdExpiresAt releases Seat on next read/reserve
    Client->>API: POST /api/bookings (expired reservationId)
    API->>DB: Release seats back to available
    API-->>Client: 400 Bad Request (Reservation expired)
  end
```

---

## Key Design Decisions & Trade-Offs

### 1. Atomic Conditional Updates vs. Multi-Document Transactions
- **Choice**: Optimistic concurrency via atomic document-level `updateMany` with a per-attempt `reservationId` and `findOneAndDelete` during confirmation.
- **Why**: Works on standalone MongoDB instances as well as single-node MongoDB Atlas clusters and `mongodb-memory-server` in CI without replica-set transaction overhead.
- **Trade-off**: Requires explicit compensation (rolling back only seats stamped with the failed request's `reservationId`), which is tested under concurrent parallel load in `backend/tests/booking.test.ts`.

### 2. Restart-Safe Seat Holds (`Seat.holdExpiresAt` + TTL Index)
- **Choice**: Persist `holdExpiresAt` on each `Seat` document alongside `Reservation.expiresAt` (with a MongoDB TTL index).
- **Why**: Render free instances spin down when idle. Relying solely on `setTimeout` would leak holds across restarts, and relying solely on MongoDB's ~60-second TTL thread could delete a `Reservation` before its `Seat` status is reverted. Checking `holdExpiresAt < now` during `cleanupExpiredReservations()` and inside `POST /api/reserve`'s filter ensures expired seats are immediately bookable regardless of server restarts or TTL timing.

### 3. Escaped-Regex Search vs. MongoDB `$text`
- **Choice**: Escaped case-insensitive regex `$or` query across `name`, `venue`, `city`, `category`, and `description`, backed by standard indexes on `dateTime`, `category`, `city`, and `slug`.
- **Why**: Supports partial substring matching (e.g. `"neon"` matching `"Neon Nights Music Festival"`) across fields cleanly for a catalog of this size, while escaping regex metacharacters prevents regex injection/ReDoS. At multi-thousand-event scale, this can be swapped for Atlas Search without changing the API contract.

### 4. Backward-Compatible Pagination & Single-Query Aggregation
- **Choice**: `GET /api/events` returns an array when `page`/`limit` are omitted and a paginated envelope when provided; seat availability is computed via a single `Seat.aggregate` `$group` query rather than N+1 `countDocuments` calls.
