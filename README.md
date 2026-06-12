# ChronoPlan

> An algorithmic, priority-driven daily activity planner that automatically slots flexible tasks into your calendar gaps.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
# Fill in DATABASE_URL, NEXTAUTH_SECRET, and Google OAuth creds

# 3. Create PostgreSQL database
psql -c "CREATE USER chronoplan_dev WITH PASSWORD 'chronoplan_secret' CREATEDB;"
psql -c "CREATE DATABASE chronoplan OWNER chronoplan_dev;"

# 4. Initialize schema + seed data
psql -d chronoplan -f src/sql/schema.sql
psql -d chronoplan -f src/sql/seeds.sql

# 5. Start dev server
npm run dev
```

Open http://localhost:3000. Demo login: `demo@chronoplan.dev` / `Password123!`

## Tech Stack

- **Frontend**: Next.js 16 (App Router) + TypeScript + Tailwind CSS
- **Backend**: Next.js API Routes (Node.js)
- **Database**: PostgreSQL 16 — raw SQL via `pg` (no ORM)
- **Auth**: NextAuth.js — Credentials + Google OAuth
- **Algorithm**: Deterministic greedy gap-fitting scheduler

## Project Structure

```
src/
├── app/api/          # REST endpoints (tasks, events, schedule, google-sync)
├── app/dashboard/    # Main calendar view
├── app/tasks/        # Full task backlog table
├── app/settings/     # Profile + Google Calendar integration
├── components/       # CalendarGrid, TaskBacklog, modals, Sidebar
├── lib/
│   ├── algorithm.ts  # Scheduling engine
│   ├── db.ts         # pg connection pool + transaction helpers
│   └── utils.ts      # Priority styles, formatters
├── sql/
│   ├── schema.sql    # DDL — all tables + indexes
│   └── seeds.sql     # Demo data
└── types/index.ts    # Shared TypeScript interfaces
```

## Scheduling Algorithm

Priority composite score = `PRIORITY_BASE + DEADLINE_AGING_BONUS`

| Priority | Base Score | Aging at <24h |
|----------|-----------|---------------|
| Critical | 1000 | +150–500 |
| High | 700 | +150–500 |
| Medium | 400 | +150–500 |
| Low | 200 | +150–500 |

Higher score = scheduled first. Prevents low-priority task starvation as deadlines approach.

## Production Build

```bash
npm run build && npm start
```
