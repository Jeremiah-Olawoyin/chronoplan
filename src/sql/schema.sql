-- ============================================================
-- ChronoPlan — Core Database Schema
-- Engine: PostgreSQL 16
-- All timestamps stored in UTC (TIMESTAMP WITH TIME ZONE)
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- Table: users
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT,            -- NULL for OAuth-only users
  name          TEXT NOT NULL,
  created_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- Table: accounts  (NextAuth OAuth token storage)
-- ============================================================
CREATE TABLE IF NOT EXISTS accounts (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider            VARCHAR(50) NOT NULL,
  provider_account_id TEXT NOT NULL,
  refresh_token       TEXT,
  access_token        TEXT,
  expires_at          INTEGER,
  token_type          VARCHAR(50),
  scope               TEXT,
  id_token            TEXT,
  UNIQUE (provider, provider_account_id)
);

-- ============================================================
-- Table: fixed_events
-- ============================================================
CREATE TABLE IF NOT EXISTS fixed_events (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title            VARCHAR(255) NOT NULL,
  description      TEXT,
  start_time       TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time         TIMESTAMP WITH TIME ZONE NOT NULL,
  is_google_synced BOOLEAN DEFAULT FALSE,
  google_event_id  TEXT UNIQUE,
  created_at       TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- Table: tasks
-- ============================================================
CREATE TABLE IF NOT EXISTS tasks (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id              UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title                VARCHAR(255) NOT NULL,
  description          TEXT,
  duration             INTEGER NOT NULL CHECK (duration > 0),  -- minutes
  deadline             TIMESTAMP WITH TIME ZONE NOT NULL,
  priority             TEXT NOT NULL DEFAULT 'MEDIUM'
                         CHECK (priority IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
  status               TEXT NOT NULL DEFAULT 'UNSCHEDULED'
                         CHECK (status IN ('UNSCHEDULED', 'SCHEDULED', 'COMPLETED')),
  scheduled_start_time TIMESTAMP WITH TIME ZONE,
  scheduled_end_time   TIMESTAMP WITH TIME ZONE,
  created_at           TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- Table: notifications
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title        VARCHAR(255) NOT NULL,
  message      TEXT NOT NULL,
  trigger_time TIMESTAMP WITH TIME ZONE NOT NULL,
  status       TEXT NOT NULL DEFAULT 'PENDING'
                 CHECK (status IN ('PENDING', 'SENT', 'FAILED')),
  created_at   TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- Performance Indexes
-- ============================================================

-- Timeline intersection scans (scheduling engine)
CREATE INDEX IF NOT EXISTS idx_fixed_events_lookup
  ON fixed_events (user_id, start_time, end_time);

-- Priority-deadline sorting for scheduling algorithm
CREATE INDEX IF NOT EXISTS idx_tasks_priority_deadline
  ON tasks (user_id, status, priority, deadline);

-- Notification polling background worker
CREATE INDEX IF NOT EXISTS idx_notifications_polling
  ON notifications (status, trigger_time);

-- Google Calendar deduplication
CREATE INDEX IF NOT EXISTS idx_fixed_events_google_id
  ON fixed_events (google_event_id) WHERE google_event_id IS NOT NULL;
