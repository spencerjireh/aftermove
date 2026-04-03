export type GameMode = 'PVP' | 'PVC' | 'CVC' | 'ANALYSIS'
export type GameSource = 'LOCAL_PLAY' | 'IMPORTED_PGN' | 'IMPORTED_FEN'
export type PlayerColor = 'WHITE' | 'BLACK'
export type GameResult = '1-0' | '0-1' | '1/2-1/2' | '*'
export type PieceKind = 'p' | 'n' | 'b' | 'r' | 'q' | 'k'

export type BoardPiece = {
  color: 'w' | 'b'
  type: PieceKind
}

export type BoardSquareState = {
  square: string
  piece: BoardPiece | null
}

export type MoveRecord = {
  ply: number
  san: string
  lan: string
  from: string
  to: string
  uci: string
  fenAfter: string
  turn: 'w' | 'b'
}

export type GameStatus = {
  isGameOver: boolean
  result: GameResult
  outcome:
    | 'CHECKMATE'
    | 'STALEMATE'
    | 'DRAW'
    | 'THREEFOLD_REPETITION'
    | 'INSUFFICIENT_MATERIAL'
    | 'TIMEOUT'
    | 'RESIGNED'
    | 'ABORTED'
    | 'IN_PROGRESS'
  winner: PlayerColor | null
  reason: string | null
  isCheck: boolean
}

export type ClockState = {
  initialMs: number
  incrementMs: number
  whiteMsRemaining: number
  blackMsRemaining: number
  runningSince: string | null
}

export type ActiveGame = {
  id: string
  mode: GameMode
  source: GameSource
  board: BoardSquareState[]
  fen: string
  pgn: string
  moveNumber: number
  sideToMove: PlayerColor
  orientation: PlayerColor
  legalMovesBySquare: Record<string, string[]>
  history: MoveRecord[]
  status: GameStatus
  clocks: ClockState
  userColor: PlayerColor | null
  engineThinking: boolean
  metadata: {
    openingName?: string | null
    event?: string | null
    whiteName?: string | null
    blackName?: string | null
    timeControl?: string | null
    termination?: string | null
  }
}

export type CreateGameInput = {
  mode: GameMode
  userColor?: PlayerColor | null
  startFen?: string
  initialClockMs?: number
  incrementMs?: number
}

export type MoveInput = {
  from: string
  to: string
  promotion?: 'q' | 'r' | 'b' | 'n'
}

export type ApplyMoveRequest = {
  gameId: string
  move: MoveInput
}

export type ApplyMoveResult = {
  game: ActiveGame
  move: MoveRecord | null
}

export type LoadGameInput = {
  pgn?: string
  fen?: string
  mode?: GameMode
  source?: GameSource
  userColor?: PlayerColor | null
}

export type SaveGameInput = {
  gameId?: string
  mode: GameMode
  source: GameSource
  userColor?: PlayerColor | null
  result: GameResult
  startFen?: string | null
  finalFen: string
  pgn: string
  whiteName?: string | null
  blackName?: string | null
  openingName?: string | null
  timeControl?: string | null
  termination?: string | null
  playedAt?: string | null
  importJobId?: string | null
}

export type SavedGameRecord = {
  id: string
  mode: GameMode
  source: GameSource
  whiteName: string | null
  blackName: string | null
  userColor: PlayerColor | null
  result: GameResult
  startFen: string | null
  finalFen: string
  pgn: string
  openingName: string | null
  timeControl: string | null
  termination: string | null
  playedAt: string | null
  createdAt: string
  updatedAt: string
  hasReview: boolean
  importJobId: string | null
}

export type ListGamesQuery = {
  search?: string
  mode?: GameMode | 'ALL'
  result?: GameResult | 'ALL'
  source?: GameSource | 'ALL'
  reviewed?: 'ALL' | 'YES' | 'NO'
}

export type PaginatedGamesResult = {
  items: SavedGameRecord[]
  total: number
}
