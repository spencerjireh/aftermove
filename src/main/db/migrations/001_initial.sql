CREATE TABLE IF NOT EXISTS migrations (
  id TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL,
  source TEXT NOT NULL,
  white_name TEXT,
  black_name TEXT,
  user_color TEXT,
  result TEXT NOT NULL,
  start_fen TEXT,
  final_fen TEXT NOT NULL,
  pgn TEXT NOT NULL,
  opening_name TEXT,
  time_control TEXT,
  termination TEXT,
  played_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  has_review INTEGER NOT NULL DEFAULT 0,
  import_job_id TEXT
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL UNIQUE,
  preset TEXT NOT NULL,
  opening_name TEXT,
  artifact_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY(game_id) REFERENCES games(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS review_moves (
  id TEXT PRIMARY KEY,
  review_id TEXT NOT NULL,
  ply INTEGER NOT NULL,
  san TEXT NOT NULL,
  uci TEXT NOT NULL,
  fen_before TEXT NOT NULL,
  fen_after TEXT NOT NULL,
  played_by TEXT NOT NULL,
  eval_before_json TEXT NOT NULL,
  eval_after_json TEXT NOT NULL,
  best_move_uci TEXT,
  best_move_san TEXT,
  best_line_json TEXT,
  category TEXT NOT NULL,
  swing INTEGER NOT NULL,
  is_turning_point INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY(review_id) REFERENCES reviews(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS coach_outputs (
  id TEXT PRIMARY KEY,
  review_id TEXT NOT NULL,
  ply_nullable INTEGER,
  kind TEXT NOT NULL,
  skill_level TEXT NOT NULL,
  prompt_version TEXT NOT NULL,
  request_json TEXT NOT NULL,
  response_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY(review_id) REFERENCES reviews(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS import_jobs (
  id TEXT PRIMARY KEY,
  source_kind TEXT NOT NULL,
  status TEXT NOT NULL,
  imported_count INTEGER NOT NULL,
  skipped_count INTEGER NOT NULL,
  failed_count INTEGER NOT NULL,
  report_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_games_updated_at ON games(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_games_mode ON games(mode);
CREATE INDEX IF NOT EXISTS idx_games_source ON games(source);
CREATE INDEX IF NOT EXISTS idx_games_result ON games(result);
