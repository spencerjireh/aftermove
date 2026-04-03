import { Chess } from 'chess.js'
import type {
  ActiveGame,
  BoardSquareState,
  SaveGameInput
} from '@shared/types/game'
import type { EngineAnalysisResult } from '@shared/types/engine'

export type AnalysisPosition = {
  ply: number
  label: string
  fen: string
  board: BoardSquareState[]
}

export const buildBoardFromFen = (fen: string): BoardSquareState[] => {
  const chess = new Chess(fen)
  const board = chess.board()
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
  const ranks = ['8', '7', '6', '5', '4', '3', '2', '1']
  return ranks.flatMap((rank, rankIndex) =>
    files.map((file, fileIndex) => ({
      square: `${file}${rank}`,
      piece: board[rankIndex][fileIndex]
        ? {
            color: board[rankIndex][fileIndex]!.color,
            type: board[rankIndex][fileIndex]!.type
          }
        : null
    }))
  )
}

export const buildAnalysisPositions = (
  pgn: string,
  startFen?: string | null
) => {
  const replay = new Chess(startFen ?? undefined)
  const loader = new Chess(startFen ?? undefined)
  loader.loadPgn(pgn)
  const moves = loader.history({ verbose: true })
  const positions: AnalysisPosition[] = [
    {
      ply: 0,
      label: 'Start',
      fen: replay.fen(),
      board: buildBoardFromFen(replay.fen())
    }
  ]

  for (const move of moves) {
    replay.move(move)
    positions.push({
      ply: positions.length,
      label: move.san,
      fen: replay.fen(),
      board: buildBoardFromFen(replay.fen())
    })
  }

  return positions
}

export const formatClock = (ms: number) => {
  const minutes = Math.floor(ms / 60000)
  const seconds = Math.floor((ms % 60000) / 1000)
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

export const currentClockValue = (
  game: ActiveGame,
  color: 'WHITE' | 'BLACK'
) => {
  const base =
    color === 'WHITE'
      ? game.clocks.whiteMsRemaining
      : game.clocks.blackMsRemaining

  if (!game.clocks.runningSince || game.status.isGameOver) {
    return base
  }

  if (game.sideToMove !== color) {
    return base
  }

  const elapsed = Date.now() - new Date(game.clocks.runningSince).getTime()
  return Math.max(0, base - elapsed)
}

export const evalPercent = (analysis: EngineAnalysisResult | null) => {
  if (!analysis) {
    return 50
  }

  const raw =
    analysis.score.type === 'mate'
      ? analysis.score.value * 1000
      : analysis.score.value
  const clamped = Math.max(-600, Math.min(600, raw))
  return 50 + clamped / 12
}

export const toSaveInput = (game: ActiveGame): SaveGameInput => ({
  mode: game.mode,
  source: game.source,
  userColor: game.userColor,
  result: game.status.result,
  startFen: null,
  finalFen: game.fen,
  pgn: game.pgn,
  whiteName: game.metadata.whiteName,
  blackName: game.metadata.blackName,
  openingName: game.metadata.openingName,
  timeControl: game.metadata.timeControl,
  termination: game.status.reason,
  playedAt: new Date().toISOString()
})
