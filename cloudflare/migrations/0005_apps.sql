ALTER TABLE passes ADD COLUMN app TEXT;
ALTER TABLE passes ADD COLUMN family TEXT;
ALTER TABLE passes ADD COLUMN detail TEXT;
CREATE INDEX passes_by_user ON passes(user_id,kind);
