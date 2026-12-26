CREATE TABLE IF NOT EXISTS mats (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  notes TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

ALTER TABLE schools ADD COLUMN mat_id TEXT;
ALTER TABLE schools ADD COLUMN display_name TEXT;
ALTER TABLE schools ADD COLUMN pilot_expires_at INTEGER;
ALTER TABLE schools ADD COLUMN feature_flags_json TEXT NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS idx_schools_mat ON schools(mat_id);
