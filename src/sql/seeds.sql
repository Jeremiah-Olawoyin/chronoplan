
-- ============================================================
-- ChronoPlan — Development Seed Data
-- Run AFTER schema.sql
-- Passwords are bcrypt hashes of "Password123!"
-- ============================================================

-- Demo user
INSERT INTO users (id, email, password_hash, name)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'demo@chronoplan.dev',
  '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/lewNBSi9BaaDJoH4.',
  'Demo User'
) ON CONFLICT (email) DO NOTHING;

-- Fixed events (relative to "today" for demo purposes, adjust dates as needed)
INSERT INTO fixed_events (user_id, title, description, start_time, end_time)
VALUES
  (
    '00000000-0000-0000-0000-000000000001',
    'CS 401 Lecture',
    'Advanced Algorithms — Room 204',
    NOW()::date + INTERVAL '9 hours',
    NOW()::date + INTERVAL '10 hours 30 minutes'
  ),
  (
    '00000000-0000-0000-0000-000000000001',
    'Team Standup',
    'Weekly sync with project team',
    NOW()::date + INTERVAL '11 hours',
    NOW()::date + INTERVAL '11 hours 30 minutes'
  ),
  (
    '00000000-0000-0000-0000-000000000001',
    'Database Systems Lab',
    'Practical session — Computer Lab B',
    NOW()::date + INTERVAL '14 hours',
    NOW()::date + INTERVAL '16 hours'
  )
ON CONFLICT DO NOTHING;

-- Backlog tasks
INSERT INTO tasks (user_id, title, description, duration, deadline, priority, status)
VALUES
  (
    '00000000-0000-0000-0000-000000000001',
    'Write Chapter 4 Draft',
    'Final year project dissertation — methodology chapter',
    120,
    NOW() + INTERVAL '3 days',
    'CRITICAL',
    'UNSCHEDULED'
  ),
  (
    '00000000-0000-0000-0000-000000000001',
    'Review Lecture Slides',
    'CS 401 revision before midterm',
    60,
    NOW() + INTERVAL '2 days',
    'HIGH',
    'UNSCHEDULED'
  ),
  (
    '00000000-0000-0000-0000-000000000001',
    'Complete Assignment 3',
    'Data structures problem set',
    90,
    NOW() + INTERVAL '5 days',
    'HIGH',
    'UNSCHEDULED'
  ),
  (
    '00000000-0000-0000-0000-000000000001',
    'Read Research Paper',
    'Scheduling algorithms survey — IEEE 2024',
    45,
    NOW() + INTERVAL '7 days',
    'MEDIUM',
    'UNSCHEDULED'
  ),
  (
    '00000000-0000-0000-0000-000000000001',
    'Update Portfolio Site',
    'Add recent projects and update bio',
    60,
    NOW() + INTERVAL '14 days',
    'LOW',
    'UNSCHEDULED'
  )
ON CONFLICT DO NOTHING;
