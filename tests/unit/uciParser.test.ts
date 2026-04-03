import { describe, expect, it } from 'vitest'
import {
  parseBestMoveLine,
  parseInfoLine
} from '../../src/main/engine/uciParser'

describe('uciParser', () => {
  it('parses info lines', () => {
    const parsed = parseInfoLine(
      'startfen',
      'info depth 12 seldepth 18 score cp 34 nodes 1000 nps 5000 time 200 pv e2e4 e7e5'
    )

    expect(parsed).toMatchObject({
      fen: 'startfen',
      depth: 12,
      selDepth: 18,
      score: { type: 'cp', value: 34, perspective: 'SIDE_TO_MOVE' },
      pv: { movesUci: ['e2e4', 'e7e5'] },
      nodes: 1000,
      nps: 5000,
      timeMs: 200
    })
  })

  it('parses bestmove lines', () => {
    expect(parseBestMoveLine('bestmove e2e4 ponder e7e5')).toEqual({
      bestMoveUci: 'e2e4',
      ponderUci: 'e7e5'
    })
  })
})
