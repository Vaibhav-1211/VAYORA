# VAYORA Deployment Guide (MongoDB Atlas → Render → Vercel)

This guide walks through deploying VAYORA on free hosting tiers:
- **Database**: MongoDB Atlas (M0 Free Tier)
- **Backend**: Render (Free Web Service via `render.yaml`)
- **Frontend**: Vercel (Hobby Tier via `frontend/vercel.json`)

---

## 1. Set Up MongoDB Atlas (Database)

1. Create a free **M0** cluster in MongoDB Atlas.
2. Under **Database Access**, create a database user with read/write permissions on the database and save the username and password.
3. Under **Network Access**, allow access from Render's dynamic outbound IPs (for a free-tier demo, add `0.0.0.0/0` — restrict this for sensitive production workloads).
4. Copy the SRV connection string and append the database name:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/vayora?retryWrites=true&w=majority
   ```

---

## 2. Deploy Backend on Render

The repo includes [`render.yaml`](../render.yaml) configured with:
- `rootDir: backend`
- `buildCommand: npm ci && npm run build`
- `startCommand: npm start` (`node dist/index.js`)
- `healthCheckPath: /api/health`

### Steps
1. In Render, choose **New + → Blueprint** (or **Web Service**) and connect your GitHub repository.
2. Confirm the root directory is `backend` and plan is **Free**.
3. Set the required environment variables in Render:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGO_URI` | Your MongoDB Atlas connection string |
| `JWT_SECRET` | Auto-generated or a long random string |
| `CORS_ORIGIN` | Your Vercel frontend URL (e.g. `https://vayora.vercel.app`, comma-separated if multiple, no trailing slash) |
| `PORT` | Injected automatically by Render (verify it is present if running outside Render) |

4. Wait for the first deploy to succeed, then verify `GET https://<your-render-service>.onrender.com/api/health` returns:
   ```json
   { "status": "ok", "db": "connected", "uptime": 12 }
   ```

---

## 3. Seed the Production Database

Run the safe idempotent seed once from your local machine pointing `MONGO_URI` at your Atlas URI (or via Render Shell):

```bash
cd backend
MONGO_URI="mongodb+srv://<username>:<password>@<cluster>.mongodb.net/vayora?retryWrites=true&w=majority" npm run seed
```

This creates the 25 upcoming events, their seats, and the demo account (`demo@vayora.app` / `Demo@1234`) without deleting existing data.

> **Warning:** Never run `npm run seed:reset` on a live database unless you intend to wipe all users, reservations, bookings, and events.

---

## 4. Deploy Frontend on Vercel

The repo includes [`frontend/vercel.json`](../frontend/vercel.json) with SPA rewrites so direct refreshes on `/events/:id` or `/login` route to `index.html`.

### Steps
1. In Vercel, import the GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Confirm Framework Preset is **Vite** (`npm run build`, output directory `dist`).
4. Add the environment variable:

| Variable | Value |
|---|---|
| `VITE_API_URL` | `https://<your-render-service>.onrender.com/api` |

5. Deploy, then copy your Vercel domain (e.g. `https://vayora.vercel.app`) back into `CORS_ORIGIN` on Render and redeploy/restart the backend if needed.

---

## 5. Troubleshooting

- **CORS errors (`Origin not allowed by CORS`)**: Check `CORS_ORIGIN` on Render matches the exact Vercel origin (`https://...`, no trailing `/`). Multiple origins must be comma-separated.
- **404 on page refresh (`/events/:id`)**: Ensure Vercel Root Directory is `frontend` so `frontend/vercel.json` is applied.
- **Slow first request (~30–60s)**: Render free-tier web services sleep after 15 minutes of inactivity. The initial `/api/events` or `/api/health` call wakes the container.
- **Atlas connection timeout on Render**: Confirm MongoDB Atlas **Network Access** includes `0.0.0.0/0` (or Render's outbound IP ranges) and that special characters in your Atlas DB password are URL-encoded.
- **Backend crashes on boot**: Check Render logs for `Missing required environment variable(s)` — all 5 backend env vars (`PORT`, `MONGO_URI`, `JWT_SECRET`, `CORS_ORIGIN`, `NODE_ENV`) are validated at startup.
