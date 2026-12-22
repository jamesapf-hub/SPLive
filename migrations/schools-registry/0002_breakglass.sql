CREATE TABLE IF NOT EXISTS admin_breakglass_sessions (
  token_hash TEXT PRIMARY KEY,
  actor_email TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_breakglass_sessions_exp
  ON admin_breakglass_sessions(expires_at);

CREATE TABLE IF NOT EXISTS admin_breakglass_attempts (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  failed_count INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,
  last_attempt_at INTEGER NOT NULL DEFAULT 0
);
