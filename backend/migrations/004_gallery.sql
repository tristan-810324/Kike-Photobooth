-- 004: Strips the owner chooses to show in the public gallery. NULL = not in the gallery.
ALTER TABLE strips ADD COLUMN IF NOT EXISTS gallery_at timestamptz;
CREATE INDEX IF NOT EXISTS strips_gallery_idx ON strips (gallery_at DESC)
  WHERE gallery_at IS NOT NULL AND deleted_at IS NULL;
