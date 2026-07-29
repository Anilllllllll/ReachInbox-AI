# 📬 ReachInbox - Production-Grade Full-Stack Email Scheduler

A high-concurrency, resilient Full Stack Email Scheduler built with **Express.js, TypeScript, PostgreSQL (Prisma ORM), BullMQ, Redis, Nodemailer (Ethereal SMTP)**, and a modern **React (Vite + Tailwind CSS)** dashboard.

---

## 📌 Architecture Diagram

```
                               ┌────────────────────────────────┐
                               │   React + Vite + TS Frontend   │
                               │  (Tailwind, React Query, RHF)  │
                               └───────────────┬────────────────┘
                                               │ HTTP / REST (JWT Auth)
                                               ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│ Express.js Backend Server (TypeScript)                                                  │
│                                                                                         │
│  [ Controllers ] ──► [ Services ] ──► [ Repositories ] ──► [ PostgreSQL via Prisma ]    │
│                           │                                                             │
│                           ▼                                                             │
│                   [ Infrastructure ]                                                    │
│               (BullMQ Queue Manager & Logger)                                           │
└───────────────────────────┬─────────────────────────────────────────────────────────────┘
                            │ Enqueue Job / Schedule
                            ▼
               ┌────────────────────────┐
               │    Redis (BullMQ)      │
               └────────────┬───────────┘
                            │ Job Dequeue / Execution
                            ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│ BullMQ Worker Service                                                                   │
│                                                                                         │
│ 1. Check DB Idempotency (Is Pending?) ──► 2. Check Redis Hourly Rate Limit (INCR)        │
│                                                   │                                     │
│               ┌───────────────────────────────────┴──────────────────┐                  │
│               │ Rate Limit Exceeded?                                 │                  │
│               ▼ YES                                                  ▼ NO               │
│  Reschedule Job in BullMQ + Update DB                 Send Email via Ethereal SMTP     │
│                                                                      │                  │
│                                                                      ▼                  │
│                                                       Record Send Event & Update DB DB  │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 📂 Folder Structure

```
ReachInbox/
├── docker-compose.yml          # PostgreSQL & Redis container setup
├── .env.example                # Shared environment variable template
├── backend/
│   ├── prisma/
│   │   └── schema.prisma       # PostgreSQL models & indexes
│   ├── src/
│   │   ├── config/             # Zod Env validation, Pino logger, Prisma client
│   │   ├── controllers/        # Request handling & HTTP status mapping
│   │   ├── services/           # Scheduling logic & crash reconciliation
│   │   ├── repositories/       # Prisma DB query abstraction layer
│   │   ├── infrastructure/     # BullMQ queues, Nodemailer Ethereal SMTP, Redis
│   │   ├── workers/            # BullMQ worker process with rate limiting
│   │   ├── middlewares/        # JWT auth & centralized error handler
│   │   ├── utils/              # Idempotency hash & Redis rate limiter
│   │   ├── routes/             # Express route definitions
│   │   ├── app.ts              # Express application configuration
│   │   └── server.ts           # HTTP server listener & worker launcher
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── api/                # Axios instance
│   │   ├── components/         # Reusable UI library (Button, Modal, Table, Badge)
│   │   ├── context/            # AuthContext & Google OAuth
│   │   ├── pages/              # Dashboard, ScheduledEmails, SentEmails, Login
│   │   ├── utils/              # Papaparse CSV parser (duplicate & format validation)
│   │   ├── App.tsx             # React Router & QueryClient Provider
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

---

## ⚡ System Mechanisms & Deep Dives

### 1. How Scheduling Works
1. User uploads a CSV file. The frontend parses the file using `Papaparse`, stripping duplicate emails and validating email formats.
2. The user configures `startTime` and `delayBetweenEmails` (e.g., 2 seconds).
3. On `POST /schedule`, the backend starts a **Prisma Database Transaction**:
   - Creates a `Campaign` record.
   - Calculates staggered scheduled times for each recipient (`startTime + index * delayBetweenEmails`).
   - Generates a **Deterministic Idempotency Key** for each recipient.
   - Batch inserts `ScheduledEmail` records into PostgreSQL.
4. After DB transaction succeeds, each job is enqueued into **BullMQ** with a calculated delay (`delay = max(0, scheduledFor - Date.now())`).
5. BullMQ returns a `jobId` which is stored back into the `ScheduledEmail` database table.

### 2. How BullMQ Works
- BullMQ uses Redis Sorted Sets (`zset`) where the score represents the execution timestamp (`Date.now() + delay`).
- BullMQ worker polls mature delayed jobs atomically.
- Worker concurrency is configurable via `WORKER_CONCURRENCY` in `.env`.
- Includes an **Exponential Backoff Retry Strategy** (`5s, 10s, 20s...`) for transient network failures.

### 3. How Persistence Works
- **PostgreSQL is the SINGLE SOURCE OF TRUTH.**
- Redis and BullMQ act *only* as the execution engine.
- Every state transition (`PENDING` ➔ `PROCESSING` ➔ `SENT` / `FAILED` / `RESCHEDULED`) is persisted in PostgreSQL.

### 4. How Restart Recovery Works (Startup Reconciliation)
- **NO CRON JOBS ARE USED.**
- When the Express backend reboots (e.g. after a crash or deployment), `ReconciliationService` executes during boot.
- It queries PostgreSQL for all `PENDING` or `RESCHEDULED` emails.
- For each record, it checks if the corresponding job exists in BullMQ. If missing, it recreates the BullMQ job with the proper remaining delay.

### 5. How Idempotency Works
- To eliminate duplicate emails under high concurrency or worker retries, a deterministic SHA-256 idempotency key is generated:
  $$\text{IdempotencyKey} = \text{SHA256}(\text{campaignId} + \text{recipientEmail} + \text{scheduledFor.toISOString()})$$
- Before sending an email, the BullMQ worker queries PostgreSQL: if status is already `SENT`, the execution is safely skipped.

### 6. How Rate Limiting Works
- Per-sender hourly limits are enforced using **Redis Atomic Counters**.
- Key format: `rate_limit:sender:{senderId}:{YYYY-MM-DD-HH}`
- Atomic execution via `INCR` + `EXPIRE 3600`.
- If `currentCount > hourlyLimit`:
  - The job is **rescheduled** to the start of the next hour window rather than failed.
  - The DB record status is updated to `RESCHEDULED`.
  - Message order and execution integrity are preserved.

---

## ⚙️ Environment Variables

Create `.env` files in both root and backend directories using `.env.example`:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# Database & Redis
DATABASE_URL=postgresql://postgres:postgrespassword@localhost:5432/reachinbox_db?schema=public
REDIS_HOST=localhost
REDIS_PORT=6379

# Authentication
JWT_SECRET=super_secret_jwt_key_reachinbox_production_grade_2026
GOOGLE_CLIENT_ID=your_google_client_id_here.apps.googleusercontent.com

# SMTP Settings (Defaults to Ethereal auto-creation if blank)
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=

# Engine Quotas
WORKER_CONCURRENCY=5
DEFAULT_HOURLY_LIMIT=10
```

---

## 🚀 How to Run

### Step 1: Start PostgreSQL & Redis via Docker
```bash
docker-compose up -d
```

### Step 2: Setup & Run Backend
```bash
cd backend
npm install
npx prisma migrate dev --name init
npm run dev
```

### Step 3: Setup & Run Frontend
```bash
cd frontend
npm install
npm run dev
```

Visit the dashboard at `http://localhost:5173`.

---

## 🔬 Demo & Verification Steps

1. **Login**: Click "Continue with Dev / Test User" or sign in with Google OAuth.
2. **Compose Campaign**:
   - Click **Compose Email**.
   - Fill in Title & Subject.
   - Upload a CSV containing sample email addresses.
   - Observe live count preview: **Valid Emails**, **Duplicates Removed**, **Invalid Ignored**.
   - Set start time to current time and delay to 2 seconds.
   - Click **Schedule Campaign**.
3. **Inspect Live Execution**:
   - Navigate to **Scheduled Emails** tab. Observe statuses transitioning from `PENDING` to `SENT`.
   - Navigate to **Sent Emails** tab. Click **View Ethereal Email** link to inspect Nodemailer HTML email output in browser!
4. **Test Crash Recovery**:
   - Schedule a delayed campaign.
   - Stop backend (`Ctrl+C`), then restart `npm run dev`.
   - Observe logs: `🔄 Starting Startup Reconciliation Service...` restoring jobs automatically.
