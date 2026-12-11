# Case Study: VAYORA — Concurrency-Safe Event Ticketing App

## Overview
VAYORA is a personal full-stack event discovery and seat-booking web application built with React, TypeScript, Node.js/Express, and MongoDB. It allows users to search and filter upcoming events, inspect interactive seat maps, place 10-minute seat holds, and confirm bookings with live price calculation.

## The Challenge
Ticket-booking systems have two classic failure modes under real-world traffic and budget hosting:
1. **Double booking:** Two users clicking the same seat concurrently can both pass a naive read-then-write check.
2. **Abandoned holds:** If a user closes their browser—or a free-tier server restarts—held seats can get stuck permanently unavailable if expiration relies on in-memory timers.

## What I Built
- **Interactive Discovery UI:** Debounced search across title, venue, city, and category synced to URL query parameters, category filter chips, fallback image handling, and `"Load more"` pagination.
- **Atomic Seat Reservation & Confirmation:** Pre-assigned `reservationId` tokens and conditional MongoDB `updateMany` operations ensure parallel requests for the same seat resolve cleanly (one `201`, one `409`) without clobbering neighboring holds during rollback.
- **Restart-Safe Hold Expiry:** Holds persist `holdExpiresAt` directly on `Seat` documents alongside a MongoDB TTL index on `Reservation`, releasing expired seats on read and reserve paths even across server restarts.
- **Production Hardening & CI:** Environment validation, `helmet`, `express-rate-limit`, strict `CORS_ORIGIN` allowlisting, Render/Vercel configs, and a Vitest + `mongodb-memory-server` integration suite running in GitHub Actions.

## Technical Highlights
- Concurrency-tested seat locking on standalone MongoDB without requiring replica-set transactions
- Server-calculated booking totals (`price × seats`) persisted on `Booking` records
- Single-query MongoDB aggregation for seat availability counts

## Tech Stack
React 18, TypeScript, Vite, Tailwind CSS, Node.js, Express, MongoDB/Mongoose, Vitest, Supertest, GitHub Actions.

## Links
- **Repository:** `[GitHub Repo](https://github.com/Vaibhav-1211/vyora)`
- **Live Demo:** `[Vercel Deployment](https://your-vayora-app.vercel.app)`
- **Architecture:** [ARCHITECTURE.md](ARCHITECTURE.md)
