import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { getUserDataPath } from '@main/utils/paths'

const migrations = [
  {
    id: '001_initial.sql',
    sql: `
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
    `
  }
]

let database: Database.Database | null = null

export const initializeDatabase = (db: Database.Database) => {
  db.pragma('foreign_keys = ON')
  migrate(db)
  return db
}

export const createInMemoryDatabase = () =>
  initializeDatabase(new Database(':memory:'))

const openDatabase = () => {
  if (database) {
    return database
  }

  const userDataPath = getUserDataPath()
  const dbPath = join(userDataPath, 'chess-coach.db')
  mkdirSync(userDataPath, { recursive: true })
  database = new Database(dbPath)
  database.pragma('journal_mode = WAL')
  initializeDatabase(database)
  return database
}

const migrate = (db: Database.Database) => {
  db.exec(
    'CREATE TABLE IF NOT EXISTS migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL)'
  )

  const applied = new Set(
    db
      .prepare('SELECT id FROM migrations')
      .all()
      .map((row) => (row as { id: string }).id)
  )

  for (const migration of migrations) {
    if (applied.has(migration.id)) {
      continue
    }

    const tx = db.transaction(() => {
      db.exec(migration.sql)
      db.prepare('INSERT INTO migrations (id, applied_at) VALUES (?, ?)').run(
        migration.id,
        new Date().toISOString()
      )
    })
    tx()
  }
}

export const getDb = () => openDatabase()
