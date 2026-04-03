import { Chess } from 'chess.js'
import { randomUUID } from 'node:crypto'
import type Database from 'better-sqlite3'
import { detectOpeningFromPgn } from '@main/opening/detectOpening'
import { classifyMove } from '@main/review/classifyMove'
import { detectTurningPoints } from '@main/review/detectTurningPoints'
import { getDb } from '@main/services/db'
import type { EngineService } from '@main/services/EngineService'
import type { GameLibraryService } from '@main/services/GameLibraryService'
import type { EngineScore } from '@shared/types/engine'
import type {
  ReviewArtifact,
  ReviewedMove,
  GenerateReviewInput
} from '@shared/types/review'

const scoreToWhiteCp = (fen: string, score: EngineScore) => {
  const signedValue =
    score.type === 'mate'
      ? score.value > 0
        ? 100000
        : -100000
      : score.value

  if (score.perspective === 'WHITE') {
    return signedValue
  }

  if (score.perspective === 'BLACK') {
    return -signedValue
  }

  return fen.split(' ')[1] === 'b' ? -signedValue : signedValue
}

export class ReviewService {
  constructor(
    private engineService: EngineService,
    private gameLibraryService: GameLibraryService,
    private db: Database.Database = getDb()
  ) {}

  async generateReview(input: GenerateReviewInput): Promise<ReviewArtifact> {
    const gameRecord = this.gameLibraryService.getGame(input.gameId)
    if (!gameRecord) {
      throw new Error('Game not found')
    }

    const chess = new Chess()
    chess.loadPgn(gameRecord.pgn)
    const moves = chess.history({ verbose: true })
    const replay = new Chess(gameRecord.startFen ?? undefined)
    const reviewedMoves: ReviewedMove[] = []
    const analysisDepth =
      input.depth ??
      (input.preset === 'DEEP' ? 14 : input.preset === 'FAST' ? 8 : 10)
    let openingName =
      detectOpeningFromPgn(gameRecord.pgn, gameRecord.startFen)?.name ??
      gameRecord.openingName

    if (moves.length > 0) {
      let before = await this.engineService.analyzePosition({
        fen: replay.fen(),
        depth: analysisDepth
      })

      for (const move of moves) {
        const fenBefore = replay.fen()
        const bestMoveSan = before.bestMoveUci
          ? this.bestMoveToSan(fenBefore, before.bestMoveUci)
          : null

        replay.move(move)
        const fenAfter = replay.fen()
        openingName =
          detectOpeningFromPgn(replay.pgn(), gameRecord.startFen)?.name ??
          openingName
        const after = await this.engineService.analyzePosition({
          fen: fenAfter,
          depth: analysisDepth
        })

        const swing =
          scoreToWhiteCp(fenAfter, after.score) -
          scoreToWhiteCp(fenBefore, before.score)
        const loss =
          move.color === 'w' ? Math.max(0, -swing) : Math.max(0, swing)

        reviewedMoves.push({
          ply: reviewedMoves.length + 1,
          san: move.san,
          uci: `${move.from}${move.to}${move.promotion ?? ''}`,
          fenBefore,
          fenAfter,
          playedBy: move.color === 'w' ? 'WHITE' : 'BLACK',
          evalBefore: before.score,
          evalAfter: after.score,
          bestMoveUci: before.bestMoveUci ?? null,
          bestMoveSan,
          bestLine: before.pv,
          category: classifyMove(loss),
          swing,
          isTurningPoint: false,
          openingNameAtMove: openingName
        })

        before = after
      }
    }

    const turningPoints = detectTurningPoints(reviewedMoves)
    const turningPointSet = new Set(
      turningPoints.map((turningPoint) => turningPoint.ply)
    )
    for (const move of reviewedMoves) {
      move.isTurningPoint = turningPointSet.has(move.ply)
    }

    const artifact: ReviewArtifact = {
      id: randomUUID(),
      gameId: gameRecord.id,
      analysisPreset: input.preset ?? 'STANDARD',
      openingName,
      reviewedMoves,
      turningPoints,
      summaryFacts: {
        whiteAccuracy: null,
        blackAccuracy: null,
        totalBlundersWhite: reviewedMoves.filter(
          (move) => move.playedBy === 'WHITE' && move.category === 'BLUNDER'
        ).length,
        totalBlundersBlack: reviewedMoves.filter(
          (move) => move.playedBy === 'BLACK' && move.category === 'BLUNDER'
        ).length,
        totalMistakesWhite: reviewedMoves.filter(
          (move) => move.playedBy === 'WHITE' && move.category === 'MISTAKE'
        ).length,
        totalMistakesBlack: reviewedMoves.filter(
          (move) => move.playedBy === 'BLACK' && move.category === 'MISTAKE'
        ).length
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    this.db.prepare('DELETE FROM reviews WHERE game_id = ?').run(gameRecord.id)
    this.db
      .prepare(
        'INSERT INTO reviews (id, game_id, preset, opening_name, artifact_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        artifact.id,
        artifact.gameId,
        artifact.analysisPreset,
        artifact.openingName ?? null,
        JSON.stringify(artifact),
        artifact.createdAt,
        artifact.updatedAt
      )

    this.gameLibraryService.markReviewed(gameRecord.id)
    return artifact
  }

  getByGameId(gameId: string): ReviewArtifact | null {
    const row = this.db
      .prepare('SELECT artifact_json FROM reviews WHERE game_id = ?')
      .get(gameId) as { artifact_json: string } | undefined
    return row ? (JSON.parse(row.artifact_json) as ReviewArtifact) : null
  }

  getById(reviewId: string): ReviewArtifact | null {
    return this.gameLibraryService.getReviewById(reviewId)
  }

  private bestMoveToSan(fen: string, bestMoveUci: string): string | null {
    try {
      const chess = new Chess(fen)
      const move = chess.move({
        from: bestMoveUci.slice(0, 2),
        to: bestMoveUci.slice(2, 4),
        promotion: bestMoveUci[4] as 'q' | 'r' | 'b' | 'n' | undefined
      })

      return move?.san ?? null
    } catch {
      return null
    }
  }
}
