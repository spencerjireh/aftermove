import { afterEach, describe, expect, it, vi } from 'vitest'
import { ChessService } from '../../src/main/services/ChessService'

describe('ChessService', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('creates a game and applies legal moves', () => {
    const service = new ChessService()
    const game = service.createGame({ mode: 'PVP' })

    expect(game.legalMovesBySquare.e2).toContain('e4')

    const result = service.applyMove({
      gameId: game.id,
      move: { from: 'e2', to: 'e4' }
    })

    expect(result.move?.san).toBe('e4')
    expect(result.game.sideToMove).toBe('BLACK')
  })

  it('exports PGN for a completed miniature', () => {
    const service = new ChessService()
    const game = service.createGame({ mode: 'PVP' })
    const moves = [
      ['f2', 'f3'],
      ['e7', 'e5'],
      ['g2', 'g4'],
      ['d8', 'h4']
    ] as const

    for (const [from, to] of moves) {
      service.applyMove({ gameId: game.id, move: { from, to } })
    }

    const pgn = service.exportPgn(game.id)
    const snapshot = service.get(game.id)

    expect(pgn).toContain('Qh4#')
    expect(snapshot?.status.outcome).toBe('CHECKMATE')
    expect(snapshot?.status.result).toBe('0-1')
  })

  it('does not double-charge clocks when reading the same game repeatedly', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'))

    const service = new ChessService()
    const game = service.createGame({ mode: 'PVP', initialClockMs: 60_000 })

    vi.setSystemTime(new Date('2026-01-01T00:00:10.000Z'))
    expect(service.get(game.id)?.clocks.whiteMsRemaining).toBe(50_000)
    expect(service.get(game.id)?.clocks.whiteMsRemaining).toBe(50_000)

    vi.setSystemTime(new Date('2026-01-01T00:00:15.000Z'))
    expect(service.flip(game.id).clocks.whiteMsRemaining).toBe(45_000)
  })
})
