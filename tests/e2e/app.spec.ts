import { test, expect } from '@playwright/test'

test.describe('Aftermove renderer smoke flows', () => {
  test('play, save, review, and explain a move', async ({ page }) => {
    await page.addInitScript(() => {
      const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
      const ranks = ['8', '7', '6', '5', '4', '3', '2', '1']

      const buildBoard = () =>
        ranks.flatMap((rank) =>
          files.map((file) => ({ square: `${file}${rank}`, piece: null }))
        )

      const createGame = (
        history = [],
        legalMovesBySquare = {},
        status = {
          isGameOver: false,
          result: '*',
          outcome: 'IN_PROGRESS',
          winner: null,
          reason: null,
          isCheck: false
        }
      ) => ({
        id: 'game-1',
        mode: 'PVP',
        source: 'LOCAL_PLAY',
        board: buildBoard(),
        fen: 'mock-fen',
        pgn: history.map((move) => move.san).join(' '),
        moveNumber: history.length + 1,
        sideToMove: history.length % 2 === 0 ? 'WHITE' : 'BLACK',
        orientation: 'WHITE',
        legalMovesBySquare,
        history,
        status,
        clocks: {
          initialMs: 300000,
          incrementMs: 2000,
          whiteMsRemaining: 300000,
          blackMsRemaining: 300000,
          runningSince: new Date().toISOString()
        },
        userColor: null,
        engineThinking: false,
        metadata: {
          whiteName: 'White',
          blackName: 'Black',
          openingName: null,
          timeControl: '5+2',
          termination: status.reason
        }
      })

      const states = [
        createGame([], { f2: ['f3'] }),
        createGame([{ ply: 1, san: 'f3', uci: 'f2f3' }], { e7: ['e5'] }),
        createGame(
          [
            { ply: 1, san: 'f3', uci: 'f2f3' },
            { ply: 2, san: 'e5', uci: 'e7e5' }
          ],
          { g2: ['g4'] }
        ),
        createGame(
          [
            { ply: 1, san: 'f3', uci: 'f2f3' },
            { ply: 2, san: 'e5', uci: 'e7e5' },
            { ply: 3, san: 'g4', uci: 'g2g4' }
          ],
          { d8: ['h4'] }
        ),
        createGame(
          [
            { ply: 1, san: 'f3', uci: 'f2f3' },
            { ply: 2, san: 'e5', uci: 'e7e5' },
            { ply: 3, san: 'g4', uci: 'g2g4' },
            { ply: 4, san: 'Qh4#', uci: 'd8h4' }
          ],
          {},
          {
            isGameOver: true,
            result: '0-1',
            outcome: 'CHECKMATE',
            winner: 'BLACK',
            reason: 'Checkmate',
            isCheck: true
          }
        )
      ]

      let gameIndex = 0
      let savedGames = []

      window.__CHAISS_TEST_API__ = {
        ping: async () => ({
          message: 'pong',
          timestamp: new Date().toISOString()
        }),
        game: {
          create: async () => {
            gameIndex = 0
            return states[gameIndex]
          },
          load: async () => states[gameIndex],
          applyMove: async () => {
            gameIndex += 1
            return {
              game: states[gameIndex],
              move: states[gameIndex].history.at(-1) ?? null
            }
          },
          undo: async () => states[Math.max(0, gameIndex - 1)],
          resign: async () => states[gameIndex],
          offerDraw: async () => states[gameIndex],
          flip: async () => states[gameIndex],
          get: async () => states[gameIndex],
          exportPgn: async () => states[gameIndex].pgn,
          exportFen: async () => states[gameIndex].fen,
          save: async () => {
            const saved = {
              id: 'saved-1',
              mode: 'PVP',
              source: 'LOCAL_PLAY',
              whiteName: 'White',
              blackName: 'Black',
              userColor: null,
              result: '0-1',
              startFen: null,
              finalFen: 'mock-fen',
              pgn: '1. f3 e5 2. g4 Qh4# 0-1',
              openingName: null,
              timeControl: '5+2',
              termination: 'Checkmate',
              playedAt: new Date().toISOString(),
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              hasReview: false,
              importJobId: null
            }
            savedGames = [saved]
            return { id: saved.id }
          }
        },
        engine: {
          analyzePosition: async () => ({
            fen: 'mock-fen',
            depth: 10,
            score: { type: 'cp', value: -300, perspective: 'SIDE_TO_MOVE' },
            pv: { movesUci: ['d8h4'] },
            bestMoveUci: 'd8h4'
          }),
          getBestMove: async () => ({
            bestMoveUci: 'd8h4',
            ponderUci: null,
            analysis: {
              fen: 'mock-fen',
              depth: 10,
              score: { type: 'cp', value: -300, perspective: 'SIDE_TO_MOVE' },
              pv: { movesUci: ['d8h4'] },
              bestMoveUci: 'd8h4'
            }
          }),
          stop: async () => undefined
        },
        review: {
          generate: async () => ({
            id: 'review-1',
            gameId: 'saved-1',
            analysisPreset: 'STANDARD',
            openingName: null,
            reviewedMoves: [
              {
                ply: 1,
                san: 'f3',
                uci: 'f2f3',
                fenBefore: 'start',
                fenAfter: 'after',
                playedBy: 'WHITE',
                evalBefore: {
                  type: 'cp',
                  value: 20,
                  perspective: 'SIDE_TO_MOVE'
                },
                evalAfter: {
                  type: 'cp',
                  value: -120,
                  perspective: 'SIDE_TO_MOVE'
                },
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
              {
                ply: 1,
                category: 'MISTAKE',
                swing: -140,
                title: 'Ply 1 turning point'
              }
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
          getByGameId: async () => null
        },
        coach: {
          status: async () => ({
            available: false,
            endpoint: 'http://127.0.0.1:11434',
            model: 'llama3.2:3b',
            detail: 'Mock offline coach'
          }),
          explainMove: async () => ({
            reviewId: 'review-1',
            ply: 1,
            summary: 'f3 was classified as mistake.',
            whyItMatters: 'The move weakened the king.',
            betterIdea: 'Develop and control the center instead.',
            whatToLearn: 'Do not loosen king safety early.',
            confidence: 'MEDIUM'
          }),
          summarizeGame: async () => ({
            reviewId: 'review-1',
            overallSummary: 'Early king-side weakening led to a fast loss.',
            keyLessons: ['Protect the king early'],
            openingNotes: [],
            recurringThemes: []
          }),
          explainOpening: async () => ({
            openingName: null,
            ideas: ['Develop safely'],
            commonMistakes: ['Do not weaken dark squares'],
            whatToAimFor: ['Control the center']
          }),
          answerFollowUp: async () => ({
            reviewId: 'review-1',
            ply: 1,
            answer:
              'King safety matters because weak pawns create tactical targets.'
          })
        },
        library: {
          list: async () => ({ items: savedGames, total: savedGames.length }),
          get: async () =>
            savedGames[0]
              ? {
                  game: savedGames[0],
                  review: null
                }
              : null
        },
        io: {
          importPgnFiles: async () => ({
            id: 'job-1',
            importedCount: 0,
            skippedCount: 0,
            failedCount: 0,
            items: []
          }),
          exportGameToPgn: async () => undefined,
          importFen: async () => ({ fen: 'mock-fen' }),
          exportPositionToFen: async () => 'mock-fen'
        },
        settings: {
          get: async () => ({
            theme: 'system',
            autoSaveGames: true,
            logLevel: 'info',
            engineDepth: 10,
            engineMoveTimeMs: 300,
            reviewDepth: 10,
            coachEndpoint: 'http://127.0.0.1:11434',
            coachModel: 'llama3.2:3b'
          }),
          update: async (input) => ({
            theme: input.theme ?? 'system',
            autoSaveGames: true,
            logLevel: 'info',
            engineDepth: input.engineDepth ?? 10,
            engineMoveTimeMs: input.engineMoveTimeMs ?? 300,
            reviewDepth: input.reviewDepth ?? 10,
            coachEndpoint: input.coachEndpoint ?? 'http://127.0.0.1:11434',
            coachModel: input.coachModel ?? 'llama3.2:3b'
          })
        }
      }
    })

    await page.goto('http://127.0.0.1:4173')

    await expect(
      page.getByText('Play, analyze, review, and improve locally.')
    ).toBeVisible()
    await page.getByRole('button', { name: 'Start game' }).click()

    for (const [from, to] of [
      ['f2', 'f3'],
      ['e7', 'e5'],
      ['g2', 'g4'],
      ['d8', 'h4']
    ]) {
      await page.getByRole('button', { name: from }).click()
      await page.getByRole('button', { name: to }).click()
    }

    await expect(page.getByText('Checkmate')).toBeVisible()
    await page.getByRole('button', { name: 'Save session' }).click()
    await page.getByRole('button', { name: 'library' }).click()
    await expect(page.getByText(/PVP · 0-1/)).toBeVisible()

    await page.getByRole('button', { name: 'Review' }).first().click()
    await page.getByRole('button', { name: 'Generate review' }).click()
    await page.getByRole('button', { name: 'Explain selected move' }).click()
    await expect(page.getByText(/classified as/i)).toBeVisible()
  })
})
