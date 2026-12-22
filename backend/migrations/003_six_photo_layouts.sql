-- The 6-photo strip needs room for six photos. Strips can now hold 1 to 6 photos.
ALTER TABLE strips DROP CONSTRAINT IF EXISTS strips_photo_count_check;
ALTER TABLE strips ADD CONSTRAINT strips_photo_count_check CHECK (photo_count BETWEEN 1 AND 6);
