-- Short-lived pseudonymous session analytics. IDs are hashed server-side and expire after 35 days.
CREATE TABLE IF NOT EXISTS analytics_sessions (
  session_hash TEXT PRIMARY KEY,
  visitor_hash TEXT NOT NULL,
  day TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  page_views INTEGER NOT NULL DEFAULT 0,
  engaged INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'direct',
  device_type TEXT NOT NULL DEFAULT 'unknown',
  landing_page TEXT NOT NULL DEFAULT '/'
);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_day ON analytics_sessions(day);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_visitor ON analytics_sessions(visitor_hash, day);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_expiry ON analytics_sessions(last_seen);
