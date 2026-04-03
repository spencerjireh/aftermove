import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { createInMemoryDatabase } from '../../src/main/services/db'
import { GameLibraryService } from '../../src/main/services/GameLibraryService'
import { ReviewService } from '../../src/main/services/ReviewService'
import type {
  EngineAnalyzeRequest,
  EngineAnalysisResult
} from '../../src/shared/types/engine'

class FakeEngineService {
  constructor(private scoresByFen: Map<string, number>) {}

  async analyzePosition(
    input: EngineAnalyzeRequest
  ): Promise<EngineAnalysisResult> {
    const value = this.scoresByFen.get(input.fen) ?? 0

    return {
      fen: input.fen,
      depth: input.depth ?? 10,
      score: { type: 'cp', value, perspective: 'SIDE_TO_MOVE' },
      pv: { movesUci: ['e2e4'] },
      bestMoveUci: 'e2e4'
    }
  }
}

const buildScoresByFen = (pgn: string, scores: number[]) => {
  const loader = new Chess()
  loader.loadPgn(pgn)

  const replay = new Chess()
  const fens = [replay.fen()]

  for (const move of loader.history({ verbose: true })) {
    replay.move(move)
    fens.push(replay.fen())
  }

  return new Map(fens.map((fen, index) => [fen, scores[index] ?? 0]))
}

describe('ReviewService integration', () => {
  it('generates and persists a review artifact', async () => {
    const db = createInMemoryDatabase()
    const library = new GameLibraryService(db)
    const pgn = '1. f3 e5 2. g4 Qh4# 0-1'
    const saved = library.saveGame({
      mode: 'ANALYSIS',
      source: 'IMPORTED_PGN',
      result: '0-1',
      finalFen: 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3',
      pgn,
      whiteName: 'White',
      blackName: 'Black'
    })

    const scoresByFen = buildScoresByFen(pgn, [20, 140, -160, 500, -100000])

    const reviewService = new ReviewService(
      new FakeEngineService(scoresByFen) as never,
      library,
      db
    )

    const review = await reviewService.generateReview({
      gameId: saved.id,
      preset: 'FAST'
    })

    expect(review.gameId).toBe(saved.id)
    expect(review.reviewedMoves.length).toBeGreaterThan(0)
    expect(review.turningPoints.length).toBeGreaterThan(0)
    expect(review.openingName).toContain("Barnes Opening")
    expect(review.reviewedMoves[0]?.bestMoveSan).toBeTruthy()
    expect(review.reviewedMoves[1]?.category).toBe('BEST')
    expect(review.reviewedMoves[2]?.category).toBe('BLUNDER')
    expect(reviewService.getByGameId(saved.id)?.id).toBe(review.id)
    expect(library.getGame(saved.id)?.hasReview).toBe(true)
  })

  it('cascades dependent coach output rows when replacing a review', async () => {
    const db = createInMemoryDatabase()
    const library = new GameLibraryService(db)
    const pgn = '1. f3 e5 2. g4 Qh4# 0-1'
    const saved = library.saveGame({
      mode: 'ANALYSIS',
      source: 'IMPORTED_PGN',
      result: '0-1',
      finalFen: 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3',
      pgn
    })

    db.prepare(
      'INSERT INTO reviews (id, game_id, preset, opening_name, artifact_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      'review-old',
      saved.id,
      'FAST',
      null,
      JSON.stringify({ id: 'review-old', gameId: saved.id }),
      new Date().toISOString(),
      new Date().toISOString()
    )

    db.prepare(
      'INSERT INTO coach_outputs (id, review_id, ply_nullable, kind, skill_level, prompt_version, request_json, response_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      'coach-output-1',
      'review-old',
      1,
      'MOVE_EXPLANATION',
      'BEGINNER',
      'v1',
      '{}',
      '{}',
      new Date().toISOString()
    )

    const scoresByFen = buildScoresByFen(pgn, [20, 140, -160, 500, -100000])
    const reviewService = new ReviewService(
      new FakeEngineService(scoresByFen) as never,
      library,
      db
    )

    await reviewService.generateReview({ gameId: saved.id, preset: 'FAST' })

    expect(
      db.prepare('SELECT COUNT(*) AS count FROM coach_outputs').get() as {
        count: number
      }
    ).toMatchObject({ count: 0 })
  })
})
