import { describe, expect, it } from 'vitest'
import { createInMemoryDatabase } from '../../src/main/services/db'
import { CoachService } from '../../src/main/services/CoachService'
import { GameLibraryService } from '../../src/main/services/GameLibraryService'
import { ReviewService } from '../../src/main/services/ReviewService'
import type { AppSettings } from '../../src/shared/types/settings'

class FakeSettingsStore {
  async getSettings(): Promise<AppSettings> {
    return {
      theme: 'system',
      autoSaveGames: true,
      logLevel: 'info',
      engineDepth: 10,
      engineMoveTimeMs: 300,
      reviewDepth: 10,
      coachEndpoint: 'http://127.0.0.1:11434',
      coachModel: 'llama3.2:3b'
    }
  }

  async updateSettings(input: Partial<AppSettings>) {
    return { ...(await this.getSettings()), ...input }
  }
}

describe('CoachService integration', () => {
  it('falls back cleanly when the runtime is unavailable', async () => {
    const db = createInMemoryDatabase()
    const library = new GameLibraryService(db)
    const saved = library.saveGame({
      mode: 'ANALYSIS',
      source: 'IMPORTED_PGN',
      result: '0-1',
      finalFen: '8/8/8/8/8/8/8/8 w - - 0 1',
      pgn: '1. f3 e5 2. g4 Qh4# 0-1'
    })

    db.prepare(
      'INSERT INTO reviews (id, game_id, preset, opening_name, artifact_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      'review-1',
      saved.id,
      'FAST',
      null,
      JSON.stringify({
        id: 'review-1',
        gameId: saved.id,
        analysisPreset: 'FAST',
        reviewedMoves: [
          {
            ply: 1,
            san: 'f3',
            uci: 'f2f3',
            fenBefore: 'start',
            fenAfter: 'after',
            playedBy: 'WHITE',
            evalBefore: { type: 'cp', value: 20, perspective: 'SIDE_TO_MOVE' },
            evalAfter: { type: 'cp', value: -120, perspective: 'SIDE_TO_MOVE' },
            bestMoveUci: 'e2e4',
            bestMoveSan: null,
            bestLine: { movesUci: ['e2e4'] },
            category: 'MISTAKE',
            swing: -140,
            isTurningPoint: true,
            openingNameAtMove: null
          }
        ],
        turningPoints: [
          { ply: 1, category: 'MISTAKE', swing: -140, title: 'test' }
        ],
        summaryFacts: {
          whiteAccuracy: null,
          blackAccuracy: null,
          totalBlundersWhite: 0,
          totalBlundersBlack: 0,
          totalMistakesWhite: 1,
          totalMistakesBlack: 0
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }),
      new Date().toISOString(),
      new Date().toISOString()
    )

    const reviewService = new ReviewService({} as never, library, db)
    const coachService = new CoachService(
      new FakeSettingsStore() as never,
      reviewService,
      db,
      async () => {
        throw new Error('offline')
      }
    )

    const status = await coachService.checkRuntime()
    const explanation = await coachService.explainMove({
      reviewId: 'review-1',
      ply: 1,
      skillLevel: 'BEGINNER'
    })

    expect(status.available).toBe(false)
    expect(explanation.summary).toContain('classified')
    expect(
      db.prepare('SELECT COUNT(*) AS count FROM coach_outputs').get() as {
        count: number
      }
    ).toMatchObject({ count: 1 })
  })

  it('reports unavailable when the configured model is missing', async () => {
    const db = createInMemoryDatabase()
    const library = new GameLibraryService(db)
    const saved = library.saveGame({
      mode: 'ANALYSIS',
      source: 'IMPORTED_PGN',
      result: '0-1',
      finalFen: '8/8/8/8/8/8/8/8 w - - 0 1',
      pgn: '1. f3 e5 2. g4 Qh4# 0-1'
    })

    db.prepare(
      'INSERT INTO reviews (id, game_id, preset, opening_name, artifact_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      'review-1',
      saved.id,
      'FAST',
      null,
      JSON.stringify({
        id: 'review-1',
        gameId: saved.id,
        analysisPreset: 'FAST',
        reviewedMoves: [],
        turningPoints: [],
        summaryFacts: {
          whiteAccuracy: null,
          blackAccuracy: null,
          totalBlundersWhite: 0,
          totalBlundersBlack: 0,
          totalMistakesWhite: 0,
          totalMistakesBlack: 0
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }),
      new Date().toISOString(),
      new Date().toISOString()
    )

    const reviewService = new ReviewService({} as never, library, db)
    const coachService = new CoachService(
      new FakeSettingsStore() as never,
      reviewService,
      db,
      async () =>
        new Response(
          JSON.stringify({
            models: [{ name: 'mistral:7b', model: 'mistral:7b' }]
          })
        )
    )

    const status = await coachService.checkRuntime()

    expect(status.available).toBe(false)
    expect(status.detail).toContain('not available')
  })

  it('falls back when the model returns invalid JSON', async () => {
    const db = createInMemoryDatabase()
    const library = new GameLibraryService(db)
    const saved = library.saveGame({
      mode: 'ANALYSIS',
      source: 'IMPORTED_PGN',
      result: '0-1',
      finalFen: '8/8/8/8/8/8/8/8 w - - 0 1',
      pgn: '1. f3 e5 2. g4 Qh4# 0-1'
    })

    db.prepare(
      'INSERT INTO reviews (id, game_id, preset, opening_name, artifact_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      'review-1',
      saved.id,
      'FAST',
      null,
      JSON.stringify({
        id: 'review-1',
        gameId: saved.id,
        analysisPreset: 'FAST',
        reviewedMoves: [
          {
            ply: 1,
            san: 'f3',
            uci: 'f2f3',
            fenBefore: 'start',
            fenAfter: 'after',
            playedBy: 'WHITE',
            evalBefore: { type: 'cp', value: 20, perspective: 'SIDE_TO_MOVE' },
            evalAfter: { type: 'cp', value: -120, perspective: 'SIDE_TO_MOVE' },
            bestMoveUci: 'e2e4',
            bestMoveSan: 'e4',
            bestLine: { movesUci: ['e2e4'] },
            category: 'MISTAKE',
            swing: -140,
            isTurningPoint: true,
            openingNameAtMove: null
          }
        ],
        turningPoints: [
          { ply: 1, category: 'MISTAKE', swing: -140, title: 'test' }
        ],
        summaryFacts: {
          whiteAccuracy: null,
          blackAccuracy: null,
          totalBlundersWhite: 0,
          totalBlundersBlack: 0,
          totalMistakesWhite: 1,
          totalMistakesBlack: 0
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }),
      new Date().toISOString(),
      new Date().toISOString()
    )

    let requestCount = 0
    const reviewService = new ReviewService({} as never, library, db)
    const coachService = new CoachService(
      new FakeSettingsStore() as never,
      reviewService,
      db,
      async (input) => {
        requestCount += 1
        if (String(input).endsWith('/api/tags')) {
          return new Response(
            JSON.stringify({
              models: [{ name: 'llama3.2:3b', model: 'llama3.2:3b' }]
            })
          )
        }

        return new Response(JSON.stringify({ response: '{"summary":true}' }))
      }
    )

    const explanation = await coachService.explainMove({
      reviewId: 'review-1',
      ply: 1,
      skillLevel: 'BEGINNER'
    })

    expect(requestCount).toBe(2)
    expect(explanation.summary).toContain('classified')
  })
})
