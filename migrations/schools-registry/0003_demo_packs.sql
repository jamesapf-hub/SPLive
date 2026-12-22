CREATE TABLE IF NOT EXISTS admin_demo_packs (
  school_code TEXT PRIMARY KEY,
  payload_json TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  created_by TEXT NOT NULL
);
