-- 008: The admin's second step is a 6-digit code sent by email, instead of an authenticator app.
-- Each code is stored only as a keyed hash, expires, and works once.
ALTER TABLE admin_accounts DROP COLUMN IF EXISTS totp_last_step;

CREATE TABLE IF NOT EXISTS admin_login_codes (
  id          uuid PRIMARY KEY,
  admin_id    uuid NOT NULL REFERENCES admin_accounts(id) ON DELETE CASCADE,
  code_hash   text NOT NULL,
  attempts    integer NOT NULL DEFAULT 0,
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_login_codes_admin_idx ON admin_login_codes (admin_id);
