-- Cloudflare D1 schema for『おにぎり、発車します！』weekly ranking
-- Run this SQL in Cloudflare Dashboard -> D1 -> Console (or via wrangler d1 execute)

CREATE TABLE IF NOT EXISTS rankings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  week_key TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'normal', 'hard')),
  name TEXT NOT NULL,
  score INTEGER NOT NULL,
  served INTEGER NOT NULL DEFAULT 0,
  expired INTEGER NOT NULL DEFAULT 0,
  max_combo INTEGER NOT NULL DEFAULT 0,
  delay_sec REAL NOT NULL DEFAULT 0,
  no_miss INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_rankings_week_diff_score
  ON rankings (week_key, difficulty, score DESC, created_at ASC);
