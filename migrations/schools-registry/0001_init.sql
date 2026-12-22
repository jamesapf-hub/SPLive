CREATE TABLE IF NOT EXISTS schools (
  code TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'pilot' CHECK (status IN ('pilot', 'active', 'suspended', 'pending_delete')),
  auth_modes_json TEXT NOT NULL DEFAULT '["local","microsoft","google"]',
  max_pupils INTEGER NOT NULL DEFAULT 600,
  dpa_version TEXT,
  dpa_accepted_at INTEGER,
  dpa_accepted_by TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  delete_after INTEGER
);

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id TEXT PRIMARY KEY,
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  school_code TEXT NOT NULL,
  details_json TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_created ON admin_audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_schools_status ON schools(status);
