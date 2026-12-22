-- 007: Two-step admin sign-in (authenticator code) and an audit log of admin actions.
-- totp_last_step remembers the last code that was used, so the same code cannot be used twice.
ALTER TABLE admin_accounts ADD COLUMN IF NOT EXISTS totp_last_step bigint;

CREATE TABLE IF NOT EXISTS admin_audit (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id    uuid REFERENCES admin_accounts(id) ON DELETE SET NULL,
  action      text NOT NULL,
  strip_id    uuid,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_audit_created_idx ON admin_audit (created_at DESC);
