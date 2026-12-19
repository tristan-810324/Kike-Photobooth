-- 002: Saved strips and their share links.

CREATE TABLE strips (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  image        bytea NOT NULL,
  thumb        bytea NOT NULL,
  gif          bytea,
  width        integer NOT NULL CHECK (width > 0),
  height       integer NOT NULL CHECK (height > 0),
  photo_count  smallint NOT NULL CHECK (photo_count BETWEEN 1 AND 4),
  layout       text NOT NULL,
  frame_id     text NOT NULL,
  caption      text NOT NULL DEFAULT '',
  back_note    text,
  back_song    text,
  back_place   text,
  unlock_at    timestamptz,
  deleted_at   timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX strips_user_created_idx ON strips (user_id, created_at DESC);
CREATE INDEX strips_deleted_idx ON strips (deleted_at) WHERE deleted_at IS NOT NULL;

CREATE TABLE shares (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  strip_id    uuid NOT NULL REFERENCES strips(id) ON DELETE CASCADE,
  token       text NOT NULL UNIQUE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  revoked_at  timestamptz
);

-- A strip has at most one working link at a time
CREATE UNIQUE INDEX shares_one_active_idx ON shares (strip_id) WHERE revoked_at IS NULL;
