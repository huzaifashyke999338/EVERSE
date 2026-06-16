# 🎮 E-Verse — Esports Tournament Management Platform

A complete **MERN** platform that replaces fragmented esports tooling (WhatsApp groups, Google Forms, manual brackets, informal payments) with one system: tournament creation, team registration, ELO-based ranking, real-time brackets, Stripe payments, waitlist automation, Circles (communities), chat, a community feed, achievements, and admin controls.

---

## ✨ Features

| Area | Highlights |
| --- | --- |
| **Auth** | Register/login, JWT, bcrypt hashing, email verification, forgot/reset password, role-based routes |
| **Roles** | Player, Organizer, Admin, Spectator (read-only public access) |
| **Teams** | Create, logo/banner, invites, captain, ELO average, history |
| **Tournaments** | Single-elimination & round-robin, Bo1/Bo3/Bo5, entry fees, prize pools, online/offline |
| **Registration** | Apply → approve/reject/waitlist → 24h payment window → auto-expire → auto-promote waitlist |
| **Payments** | Stripe Checkout (test mode) + webhook verification, organizer notifications |
| **Brackets** | ELO seeding, dnd-kit editor, lockable, live updates via Socket.IO |
| **Matches** | Game-by-game results, auto winner detection, ELO updates, advancement |
| **ELO** | Default 1000, K=32, tiers (Bronze/Silver/Gold/Platinum), player + team |
| **Leaderboards** | Global player, global team, per-Circle |
| **Circles** | Public/private communities, owner/mod roles, hosted tournaments, leaderboard |
| **Chat** | Real-time DM / team / circle + announcement channels, online status, typing |
| **Feed** | Posts, likes, comments, game/region filters, activity posts |
| **Achievements** | First tournament, winner, MVP, winning streak, active participant |
| **Search** | Players, teams, tournaments, circles with rich filters |
| **Admin** | User/role management, suspensions, moderation, analytics |

---

## 🧱 Tech Stack

**Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios, Socket.IO client, dnd-kit, Context API, react-hot-toast.

**Backend:** Node.js, Express, MongoDB Atlas, Mongoose, Socket.IO, JWT, bcryptjs, Nodemailer, Stripe, Cloudinary, Multer, node-cron.

**Deploy:** Frontend → Vercel · Backend → Render · DB → MongoDB Atlas · Media → Cloudinary · Stripe test mode.

---

## 📁 Project Structure

```
.
├── backend/
│   ├── server.js            # Express + Socket.IO entry
│   ├── socket.js            # Socket rooms & chat relay
│   ├── config/              # db, cloudinary, stripe
│   ├── models/              # 11 Mongoose models
│   ├── routes/              # REST routes
│   ├── controllers/         # route handlers
│   ├── middleware/          # auth, rbac, upload, error
│   ├── utils/               # elo, bracket, achievements, email, seed
│   └── jobs/                # paymentDeadlineJob (node-cron)
└── frontend/
    └── src/
        ├── api/             # axios instance + interceptors
        ├── context/         # AuthContext, SocketContext
        ├── hooks/           # useAuth, useSocket
        ├── components/      # UI + bracket editor + chat
        ├── pages/           # all routed pages
        └── utils/           # elo, formatDate
```

---

## 🚀 Local Setup

### Prerequisites
- Node.js 18+ and npm
- A MongoDB connection string (MongoDB Atlas free tier works)
- (Optional) Cloudinary, Stripe test keys, and SMTP creds — the app degrades gracefully without them in dev (emails log to console, image uploads are skipped).

### 1. Backend

```bash
cd backend
cp .env.example .env      # then edit .env with your values
npm install
npm run seed              # optional: demo users, teams, a tournament
npm run dev               # starts on http://localhost:5000
```

Minimum `.env` to boot:
```
MONGO_URI=mongodb+srv://...
JWT_SECRET=some_long_random_string
CLIENT_URL=http://localhost:5173
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env      # optional; dev proxy points /api to :5000 by default
npm install
npm run dev               # starts on http://localhost:5173
```

The Vite dev server proxies `/api` to the backend, so no extra config is needed locally.

### Demo accounts (after `npm run seed`)
| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@everse.gg | password123 |
| Organizer | org@everse.gg | password123 |
| Player | player1@everse.gg | password123 |

---

## 💳 Stripe Webhook (local testing)

Use the Stripe CLI to forward webhooks to the backend:

```bash
stripe listen --forward-to localhost:5000/api/payments/webhook
```

Copy the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET`. The webhook confirms paid registrations; there's also a `/api/payments/verify/:sessionId` fallback used after the Checkout redirect.

> If `STRIPE_WEBHOOK_SECRET` is unset, the backend parses the webhook body unsigned (dev only — never do this in production).

---

## ⏱️ Background Jobs

`jobs/paymentDeadlineJob.js` runs every minute via `node-cron`:
1. Finds `approved` + `unpaid` registrations past their 24h `paymentDeadline`.
2. Marks them `expired` and notifies the captain.
3. Auto-promotes the next `waitlisted` team into the freed slot.

---

## 🔌 Real-time Events (Socket.IO)

**Rooms:** `tournament:{id}`, `team:{id}`, `circle:{id}`, `dm:{userA-userB}`, `user:{id}`

**Events:** `bracket-update`, `score-update`, `match-start`, `match-complete`, `team-update`, `circle-update`, `payment-confirmed`, `friend-message`, `team-chat`, `circle-chat`, `announcement`, `presence`, `achievement`.

---

## ☁️ Deployment

### Backend → Render
- Use `backend/render.yaml` (Blueprint) or create a Web Service with root `backend`, build `npm install`, start `npm start`.
- Set all env vars from `.env.example` in the dashboard.
- Health check path: `/api/health`.
- Set `CLIENT_URL` to your Vercel URL (comma-separate multiple origins).

### Frontend → Vercel
- Import the repo, set the project root to `frontend`.
- Build command `npm run build`, output dir `dist`.
- Env vars: `VITE_API_URL` and `VITE_SOCKET_URL` → your Render URL.
- `vercel.json` handles SPA rewrites.

### Database → MongoDB Atlas
- Create a free cluster, add a DB user, allow network access, copy the URI into `MONGO_URI`.

### Stripe
- Add your Render webhook endpoint `https://<api>/api/payments/webhook` in the Stripe dashboard and copy the signing secret.

---

## 🔐 Security Notes
- JWT in `Authorization: Bearer` header; Axios interceptor attaches it and bounces on 401.
- Passwords hashed with bcrypt; reset/verify tokens are SHA-256 hashed at rest.
- RBAC middleware guards organizer/admin routes.
- Stripe webhook signature verification.
- Mongoose indexes on frequently-queried fields.
- All secrets via environment variables (never commit `.env`).

---

## 📜 ELO Formula

```
Expected = 1 / (1 + 10 ^ ((OpponentELO - YourELO) / 400))
NewELO   = OldELO + K × (Actual - Expected)     // K = 32
```
Team ELO is the average of current members' ELO and is used for bracket seeding.

---

## 📄 License
MIT — built as a full-stack reference implementation.
