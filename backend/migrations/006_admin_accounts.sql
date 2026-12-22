-- 006: Admin accounts with an email and password, separate from Google users.
-- Created from the command line (npm run admin:create). Passwords are stored as scrypt hashes only.
CREATE TABLE IF NOT EXISTS admin_accounts (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email            text NOT NULL UNIQUE,
  password_hash   text NOT NULL,
  failed_attempts  integer NOT NULL DEFAULT 0,
  locked_until     timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now()
);
