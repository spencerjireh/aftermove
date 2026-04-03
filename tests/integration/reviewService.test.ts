import { describe, expect, it } from 'vitest'
import { createInMemoryDatabase } from '../../src/main/services/db'
import { GameLibraryService } from '../../src/main/services/GameLibraryService'
import { ReviewService } from '../../src/main/services/ReviewService'
import type {
  EngineAnalyzeRequest,
  EngineAnalysisResult
} from '../../src/shared/types/engine'

class FakeEngineService {
  async analyzePosition(
    input: EngineAnalyzeRequest
  ): Promise<EngineAnalysisResult> {
    const map: Record<string, number> = {
      start: 20,
      after1: 15,
      after2: -120,
      after3: -350
    }
    const value = map[input.fen] ?? 0

    return {
      fen: input.fen,
      depth: input.depth ?? 10,
      score: { type: 'cp', value, perspective: 'SIDE_TO_MOVE' },
      pv: { movesUci: ['e2e4'] },
      bestMoveUci: 'e2e4'
    }
  }
}

describe('ReviewService integration', () => {
  it('generates and persists a review artifact', async () => {
    const db = createInMemoryDatabase()
    const library = new GameLibraryService(db)
    const saved = library.saveGame({
      mode: 'ANALYSIS',
      source: 'IMPORTED_PGN',
      result: '0-1',
      finalFen: 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3',
      pgn: '1. f3 e5 2. g4 Qh4# 0-1',
      whiteName: 'White',
      blackName: 'Black'
    })

    const reviewService = new ReviewService(
      new FakeEngineService() as never,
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
    expect(reviewService.getByGameId(saved.id)?.id).toBe(review.id)
    expect(library.getGame(saved.id)?.hasReview).toBe(true)
  })
})
