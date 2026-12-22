-- 005: Gallery review. gallery_at = the owner asked to share it. gallery_approved_at = the team approved it.
-- Only approved strips are shown in the gallery.
ALTER TABLE strips ADD COLUMN IF NOT EXISTS gallery_approved_at timestamptz;
DROP INDEX IF EXISTS strips_gallery_idx;
CREATE INDEX IF NOT EXISTS strips_gallery_idx ON strips (gallery_approved_at DESC)
  WHERE gallery_approved_at IS NOT NULL AND deleted_at IS NULL;
