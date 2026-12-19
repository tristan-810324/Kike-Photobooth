-- 001: Users table para sa Google Sign-In.
-- Walang password_hash dahil Google ang nagbe-verify ng login.
-- gen_random_uuid() ay built-in sa PostgreSQL 13 pataas.

CREATE TABLE IF NOT EXISTS users (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  google_sub  text NOT NULL UNIQUE,
  email       text NOT NULL,
  name        text NOT NULL,
  avatar_url  text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
