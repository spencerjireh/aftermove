import { randomUUID } from 'node:crypto'
import { getDb } from '@main/services/db'
import type Database from 'better-sqlite3'
import type {
  ListGamesQuery,
  PaginatedGamesResult,
  SaveGameInput,
  SavedGameRecord
} from '@shared/types/game'
import type { GameWithReview } from '@shared/types/library'
import type { ReviewArtifact } from '@shared/types/review'

const mapGameRow = (row: Record<string, unknown>): SavedGameRecord => ({
  id: String(row.id),
  mode: row.mode as SavedGameRecord['mode'],
  source: row.source as SavedGameRecord['source'],
  whiteName: (row.white_name as string | null) ?? null,
  blackName: (row.black_name as string | null) ?? null,
  userColor: (row.user_color as SavedGameRecord['userColor']) ?? null,
  result: row.result as SavedGameRecord['result'],
  startFen: (row.start_fen as string | null) ?? null,
  finalFen: String(row.final_fen),
  pgn: String(row.pgn),
  openingName: (row.opening_name as string | null) ?? null,
  timeControl: (row.time_control as string | null) ?? null,
  termination: (row.termination as string | null) ?? null,
  playedAt: (row.played_at as string | null) ?? null,
  createdAt: String(row.created_at),
  updatedAt: String(row.updated_at),
  hasReview: Boolean(row.has_review),
  importJobId: (row.import_job_id as string | null) ?? null
})

export class GameLibraryService {
  constructor(private db: Database.Database = getDb()) {}

  saveGame(input: SaveGameInput): SavedGameRecord {
    const now = new Date().toISOString()
    const id = input.gameId ?? randomUUID()

    this.db
      .prepare(
        `INSERT INTO games (
          id, mode, source, white_name, black_name, user_color, result, start_fen,
          final_fen, pgn, opening_name, time_control, termination, played_at,
          created_at, updated_at, has_review, import_job_id
        ) VALUES (
          @id, @mode, @source, @whiteName, @blackName, @userColor, @result, @startFen,
          @finalFen, @pgn, @openingName, @timeControl, @termination, @playedAt,
          @createdAt, @updatedAt, 0, @importJobId
        )
        ON CONFLICT(id) DO UPDATE SET
          mode = excluded.mode,
          source = excluded.source,
          white_name = excluded.white_name,
          black_name = excluded.black_name,
          user_color = excluded.user_color,
          result = excluded.result,
          start_fen = excluded.start_fen,
          final_fen = excluded.final_fen,
          pgn = excluded.pgn,
          opening_name = excluded.opening_name,
          time_control = excluded.time_control,
          termination = excluded.termination,
          played_at = excluded.played_at,
          updated_at = excluded.updated_at,
          import_job_id = excluded.import_job_id`
      )
      .run({
        id,
        mode: input.mode,
        source: input.source,
        whiteName: input.whiteName ?? null,
        blackName: input.blackName ?? null,
        userColor: input.userColor ?? null,
        result: input.result,
        startFen: input.startFen ?? null,
        finalFen: input.finalFen,
        pgn: input.pgn,
        openingName: input.openingName ?? null,
        timeControl: input.timeControl ?? null,
        termination: input.termination ?? null,
        playedAt: input.playedAt ?? null,
        createdAt: now,
        updatedAt: now,
        importJobId: input.importJobId ?? null
      })

    return this.getGame(id)!
  }

  listGames(query: ListGamesQuery): PaginatedGamesResult {
    const clauses: string[] = []
    const params: Record<string, unknown> = {}

    if (query.search) {
      clauses.push(
        '(white_name LIKE @search OR black_name LIKE @search OR opening_name LIKE @search)'
      )
      params.search = `%${query.search}%`
    }

    if (query.mode && query.mode !== 'ALL') {
      clauses.push('mode = @mode')
      params.mode = query.mode
    }

    if (query.result && query.result !== 'ALL') {
      clauses.push('result = @result')
      params.result = query.result
    }

    if (query.source && query.source !== 'ALL') {
      clauses.push('source = @source')
      params.source = query.source
    }

    if (query.reviewed && query.reviewed !== 'ALL') {
      clauses.push('has_review = @reviewed')
      params.reviewed = query.reviewed === 'YES' ? 1 : 0
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
    const items = this.db
      .prepare(
        `SELECT * FROM games ${where} ORDER BY updated_at DESC LIMIT 100`
      )
      .all(params)
      .map((row) => mapGameRow(row as Record<string, unknown>))

    return { items, total: items.length }
  }

  getGame(gameId: string): SavedGameRecord | null {
    const row = this.db.prepare('SELECT * FROM games WHERE id = ?').get(gameId)
    return row ? mapGameRow(row as Record<string, unknown>) : null
  }

  getGameByPgn(pgn: string): SavedGameRecord | null {
    const row = this.db.prepare('SELECT * FROM games WHERE pgn = ?').get(pgn)
    return row ? mapGameRow(row as Record<string, unknown>) : null
  }

  getGameWithReview(gameId: string): GameWithReview | null {
    const game = this.getGame(gameId)
    if (!game) {
      return null
    }

    const reviewRow = this.db
      .prepare('SELECT artifact_json FROM reviews WHERE game_id = ?')
      .get(gameId) as { artifact_json: string } | undefined

    const review = reviewRow
      ? (JSON.parse(reviewRow.artifact_json) as ReviewArtifact)
      : null

    return { game, review }
  }

  getReviewById(reviewId: string): ReviewArtifact | null {
    const reviewRow = this.db
      .prepare('SELECT artifact_json FROM reviews WHERE id = ?')
      .get(reviewId) as { artifact_json: string } | undefined

    return reviewRow
      ? (JSON.parse(reviewRow.artifact_json) as ReviewArtifact)
      : null
  }

  markReviewed(gameId: string) {
    this.db
      .prepare('UPDATE games SET has_review = 1, updated_at = ? WHERE id = ?')
      .run(new Date().toISOString(), gameId)
  }
}
