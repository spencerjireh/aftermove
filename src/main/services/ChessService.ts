import { Chess } from 'chess.js'
import { randomUUID } from 'node:crypto'
import {
  detectOpening,
  detectOpeningFromPgn
} from '@main/opening/detectOpening'
import type {
  ActiveGame,
  ApplyMoveRequest,
  ApplyMoveResult,
  BoardSquareState,
  ClockState,
  CreateGameInput,
  GameStatus,
  LoadGameInput,
  MoveInput,
  MoveRecord,
  PlayerColor,
  SaveGameInput
} from '@shared/types/game'

type GameSession = {
  id: string
  mode: ActiveGame['mode']
  source: ActiveGame['source']
  userColor: PlayerColor | null
  orientation: PlayerColor
  chess: Chess
  clocks: ClockState
  engineThinking: boolean
  metadata: ActiveGame['metadata']
  startFen: string | null
  savedGameId: string | null
  lastMoveStartedAt: number | null
  overriddenStatus?: GameStatus
}

const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const ranks = ['8', '7', '6', '5', '4', '3', '2', '1']

const buildBoard = (chess: Chess): BoardSquareState[] => {
  const board = chess.board()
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

const createClockState = (
  initialMs = 5 * 60 * 1000,
  incrementMs = 0
): ClockState => ({
  initialMs,
  incrementMs,
  whiteMsRemaining: initialMs,
  blackMsRemaining: initialMs,
  runningSince: new Date().toISOString()
})

const getOutcome = (chess: Chess): GameStatus => {
  if (chess.isCheckmate()) {
    return {
      isGameOver: true,
      result: chess.turn() === 'w' ? '0-1' : '1-0',
      outcome: 'CHECKMATE',
      winner: chess.turn() === 'w' ? 'BLACK' : 'WHITE',
      reason: 'Checkmate',
      isCheck: true
    }
  }

  if (chess.isStalemate()) {
    return {
      isGameOver: true,
      result: '1/2-1/2',
      outcome: 'STALEMATE',
      winner: null,
      reason: 'Stalemate',
      isCheck: false
    }
  }

  if (chess.isThreefoldRepetition()) {
    return {
      isGameOver: true,
      result: '1/2-1/2',
      outcome: 'THREEFOLD_REPETITION',
      winner: null,
      reason: 'Threefold repetition',
      isCheck: false
    }
  }

  if (chess.isInsufficientMaterial()) {
    return {
      isGameOver: true,
      result: '1/2-1/2',
      outcome: 'INSUFFICIENT_MATERIAL',
      winner: null,
      reason: 'Insufficient material',
      isCheck: false
    }
  }

  if (chess.isDraw()) {
    return {
      isGameOver: true,
      result: '1/2-1/2',
      outcome: 'DRAW',
      winner: null,
      reason: 'Draw',
      isCheck: chess.inCheck()
    }
  }

  return {
    isGameOver: false,
    result: '*',
    outcome: 'IN_PROGRESS',
    winner: null,
    reason: null,
    isCheck: chess.inCheck()
  }
}

const updateOpeningMetadata = (session: GameSession) => {
  const detected = detectOpening(session.chess.fen())
  if (detected?.name) {
    session.metadata.openingName = detected.name
  }
}

export class ChessService {
  private games = new Map<string, GameSession>()

  createGame(input: CreateGameInput): ActiveGame {
    const chess = input.startFen ? new Chess(input.startFen) : new Chess()
    const id = randomUUID()
    const game: GameSession = {
      id,
      mode: input.mode,
      source: input.startFen ? 'IMPORTED_FEN' : 'LOCAL_PLAY',
      userColor: input.userColor ?? null,
      orientation: input.userColor ?? 'WHITE',
      chess,
      clocks: createClockState(input.initialClockMs, input.incrementMs),
      engineThinking: false,
      metadata: {
        whiteName: input.userColor === 'BLACK' ? 'Stockfish' : 'White',
        blackName:
          input.mode === 'PVC' && input.userColor !== 'BLACK'
            ? 'Stockfish'
            : 'Black',
        timeControl: `${Math.floor((input.initialClockMs ?? 300000) / 60000)}+${Math.floor((input.incrementMs ?? 0) / 1000)}`,
        openingName: null,
        termination: null
      },
      startFen: input.startFen ?? null,
      savedGameId: null,
      lastMoveStartedAt: Date.now()
    }

    updateOpeningMetadata(game)

    this.games.set(id, game)
    return this.toActiveGame(game)
  }

  load(input: LoadGameInput): ActiveGame {
    const chess = new Chess()

    if (input.pgn) {
      chess.loadPgn(input.pgn)
    } else if (input.fen) {
      chess.load(input.fen)
    }

    const id = randomUUID()
    const game: GameSession = {
      id,
      mode: input.mode ?? 'ANALYSIS',
      source: input.source ?? (input.pgn ? 'IMPORTED_PGN' : 'IMPORTED_FEN'),
      userColor: input.userColor ?? null,
      orientation: input.userColor ?? 'WHITE',
      chess,
      clocks: createClockState(),
      engineThinking: false,
      metadata: {
        whiteName: chess.header().White ?? 'White',
        blackName: chess.header().Black ?? 'Black',
        timeControl: chess.header().TimeControl ?? null,
        termination: chess.header().Termination ?? null,
        openingName: input.pgn
          ? chess.header().Opening ?? detectOpeningFromPgn(chess.pgn(), input.fen)?.name
          : detectOpening(chess.fen())?.name ?? null
      },
      startFen: input.fen ?? null,
      savedGameId: null,
      lastMoveStartedAt: Date.now()
    }

    this.games.set(id, game)
    return this.toActiveGame(game)
  }

  get(gameId: string) {
    const session = this.games.get(gameId)
    return session ? this.toActiveGame(session) : null
  }

  getSnapshotForPersistence(gameId: string): SaveGameInput {
    const session = this.getSession(gameId)
    const activeGame = this.toActiveGame(session)

    return {
      gameId: session.savedGameId ?? undefined,
      mode: session.mode,
      source: session.source,
      userColor: session.userColor,
      result: activeGame.status.result,
      startFen: session.startFen,
      finalFen: activeGame.fen,
      pgn: activeGame.pgn,
      whiteName: activeGame.metadata.whiteName,
      blackName: activeGame.metadata.blackName,
      openingName: activeGame.metadata.openingName,
      timeControl: activeGame.metadata.timeControl,
      termination: activeGame.status.reason,
      playedAt: new Date().toISOString()
    }
  }

  markSaved(gameId: string, savedGameId: string) {
    const session = this.getSession(gameId)
    session.savedGameId = savedGameId
  }

  applyMove(input: ApplyMoveRequest): ApplyMoveResult {
    return this.applyMoveInternal(input.gameId, input.move)
  }

  applyEngineMove(gameId: string, move: MoveInput): ApplyMoveResult {
    return this.applyMoveInternal(gameId, move)
  }

  undoMove(gameId: string): ActiveGame {
    const session = this.getSession(gameId)
    session.chess.undo()
    session.chess.undo()
    session.overriddenStatus = undefined
    session.lastMoveStartedAt = Date.now()
    session.metadata.openingName =
      detectOpeningFromPgn(session.chess.pgn(), session.startFen)?.name ?? null
    return this.toActiveGame(session)
  }

  resign(gameId: string): ActiveGame {
    const session = this.getSession(gameId)
    session.overriddenStatus = {
      isGameOver: true,
      result: session.chess.turn() === 'w' ? '0-1' : '1-0',
      outcome: 'RESIGNED',
      winner: session.chess.turn() === 'w' ? 'BLACK' : 'WHITE',
      reason: `${session.chess.turn() === 'w' ? 'White' : 'Black'} resigned`,
      isCheck: session.chess.inCheck()
    }
    return this.toActiveGame(session)
  }

  offerDraw(gameId: string): ActiveGame {
    const session = this.getSession(gameId)
    session.overriddenStatus = {
      isGameOver: true,
      result: '1/2-1/2',
      outcome: 'DRAW',
      winner: null,
      reason: 'Draw agreed',
      isCheck: session.chess.inCheck()
    }
    return this.toActiveGame(session)
  }

  flip(gameId: string): ActiveGame {
    const session = this.getSession(gameId)
    session.orientation = session.orientation === 'WHITE' ? 'BLACK' : 'WHITE'
    return this.toActiveGame(session)
  }

  setEngineThinking(gameId: string, engineThinking: boolean) {
    const session = this.getSession(gameId)
    session.engineThinking = engineThinking
  }

  exportFen(gameId: string) {
    return this.getSession(gameId).chess.fen()
  }

  exportPgn(gameId: string) {
    return this.getSession(gameId).chess.pgn()
  }

  private applyMoveInternal(gameId: string, move: MoveInput): ApplyMoveResult {
    const session = this.getSession(gameId)
    this.consumeClock(session)

    const applied = session.chess.move({
      from: move.from,
      to: move.to,
      promotion: move.promotion
    })

    if (!applied) {
      throw new Error('Illegal move')
    }

    this.applyIncrement(session, applied.color)
    session.overriddenStatus = undefined
    session.lastMoveStartedAt = Date.now()
    updateOpeningMetadata(session)

    return {
      game: this.toActiveGame(session),
      move: {
        ply: session.chess.history().length,
        san: applied.san,
        lan: applied.lan,
        from: applied.from,
        to: applied.to,
        uci: `${applied.from}${applied.to}${applied.promotion ?? ''}`,
        fenAfter: session.chess.fen(),
        turn: applied.color
      }
    }
  }

  private consumeClock(session: GameSession) {
    if (!session.lastMoveStartedAt || session.overriddenStatus?.isGameOver) {
      return
    }

    const now = Date.now()
    const elapsed = now - session.lastMoveStartedAt
    session.lastMoveStartedAt = now
    session.clocks.runningSince = new Date(now).toISOString()

    if (session.chess.turn() === 'w') {
      session.clocks.whiteMsRemaining = Math.max(
        0,
        session.clocks.whiteMsRemaining - elapsed
      )
    } else {
      session.clocks.blackMsRemaining = Math.max(
        0,
        session.clocks.blackMsRemaining - elapsed
      )
    }

    if (
      session.clocks.whiteMsRemaining === 0 ||
      session.clocks.blackMsRemaining === 0
    ) {
      session.overriddenStatus = {
        isGameOver: true,
        result: session.clocks.whiteMsRemaining === 0 ? '0-1' : '1-0',
        outcome: 'TIMEOUT',
        winner: session.clocks.whiteMsRemaining === 0 ? 'BLACK' : 'WHITE',
        reason: 'Flag fell',
        isCheck: session.chess.inCheck()
      }
    }
  }

  private applyIncrement(session: GameSession, movedColor: 'w' | 'b') {
    if (movedColor === 'w') {
      session.clocks.whiteMsRemaining += session.clocks.incrementMs
    } else {
      session.clocks.blackMsRemaining += session.clocks.incrementMs
    }
    session.clocks.runningSince = new Date().toISOString()
  }

  private toActiveGame(session: GameSession): ActiveGame {
    this.consumeClock(session)

    const historyVerbose = session.chess.history({ verbose: true })
    const history: MoveRecord[] = []
    const replay = new Chess(session.startFen ?? undefined)
    for (const move of historyVerbose) {
      replay.move(move)
      history.push({
        ply: history.length + 1,
        san: move.san,
        lan: move.lan,
        from: move.from,
        to: move.to,
        uci: `${move.from}${move.to}${move.promotion ?? ''}`,
        fenAfter: replay.fen(),
        turn: move.color
      })
    }

    const legalMovesBySquare = Object.fromEntries(
      buildBoard(session.chess)
        .filter((square) => square.piece?.color === session.chess.turn())
        .map((square) => [
          square.square,
          session.chess
            .moves({ square: square.square, verbose: true })
            .map((move) => move.to)
        ])
    )

    return {
      id: session.id,
      mode: session.mode,
      source: session.source,
      board: buildBoard(session.chess),
      fen: session.chess.fen(),
      pgn: session.chess.pgn(),
      moveNumber: session.chess.moveNumber(),
      sideToMove: session.chess.turn() === 'w' ? 'WHITE' : 'BLACK',
      orientation: session.orientation,
      legalMovesBySquare,
      history,
      status: session.overriddenStatus ?? getOutcome(session.chess),
      clocks: session.clocks,
      userColor: session.userColor,
      engineThinking: session.engineThinking,
      metadata: session.metadata
    }
  }

  private getSession(gameId: string) {
    const session = this.games.get(gameId)
    if (!session) {
      throw new Error(`Unknown game: ${gameId}`)
    }
    return session
  }
}
