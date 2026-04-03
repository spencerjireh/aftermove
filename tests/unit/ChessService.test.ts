import { describe, expect, it } from 'vitest'
import { ChessService } from '../../src/main/services/ChessService'

describe('ChessService', () => {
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
})
