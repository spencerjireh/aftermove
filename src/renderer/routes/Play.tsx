import { ChessBoard } from '@renderer/components/ChessBoard'
import { currentClockValue, formatClock } from '@renderer/utils/game'
import type { ActiveGame, GameMode, PlayerColor } from '@shared/types/game'

type PlayRouteProps = {
  currentGame: ActiveGame | null
  currentMode: GameMode
  userColor: PlayerColor
  modeOptions: GameMode[]
  selectedSquare: string | null
  dragSquare: string | null
  fenInput: string
  onSetCurrentMode: (mode: GameMode) => void
  onSetUserColor: (color: PlayerColor) => void
  onSetFenInput: (value: string) => void
  onSetDragSquare: (square: string | null) => void
  onSetSelectedSquare: (square: string | null) => void
  onStartGame: () => Promise<void>
  onHandleSquareClick: (square: string) => Promise<void>
  onFlip: () => Promise<void>
  onUndo: () => Promise<void>
  onResign: () => Promise<void>
  onOfferDraw: () => Promise<void>
  onManualSaveGame: () => Promise<void>
  onExportGame: () => Promise<void>
  onExportFenToBox: () => Promise<void>
  onImportFen: () => Promise<void>
}

export const PlayRoute = ({
  currentGame,
  currentMode,
  userColor,
  modeOptions,
  selectedSquare,
  dragSquare,
  fenInput,
  onSetCurrentMode,
  onSetUserColor,
  onSetFenInput,
  onSetDragSquare,
  onSetSelectedSquare,
  onStartGame,
  onHandleSquareClick,
  onFlip,
  onUndo,
  onResign,
  onOfferDraw,
  onManualSaveGame,
  onExportGame,
  onExportFenToBox,
  onImportFen
}: PlayRouteProps) => {
  const displayedWhiteClock = currentGame
    ? formatClock(currentClockValue(currentGame, 'WHITE'))
    : '--:--'
  const displayedBlackClock = currentGame
    ? formatClock(currentClockValue(currentGame, 'BLACK'))
    : '--:--'

  return (
    <section className="workspace">
      <div className="board-column">
        <div className="clock-row">
          <div className="clock-card">Black {displayedBlackClock}</div>
          <div className="clock-card">White {displayedWhiteClock}</div>
        </div>
        <div className="panel">
          {currentGame ? (
            <ChessBoard
              board={currentGame.board}
              orientation={currentGame.orientation}
              selectedSquare={selectedSquare}
              legalTargets={
                selectedSquare
                  ? (currentGame.legalMovesBySquare[selectedSquare] ?? [])
                  : []
              }
              onSquareClick={(square) => void onHandleSquareClick(square)}
              onPieceDragStart={(square) => {
                onSetDragSquare(square)
                onSetSelectedSquare(square)
              }}
              onPieceDrop={(square) => {
                if (dragSquare) {
                  void onHandleSquareClick(square)
                }
                onSetDragSquare(null)
              }}
            />
          ) : (
            <div className="empty-state">
              Start a new game to open the board.
            </div>
          )}
        </div>
      </div>

      <div className="sidebar">
        <section className="panel stack">
          <h2>New Game</h2>
          <div className="field-row">
            {modeOptions.map((mode) => (
              <button
                key={mode}
                type="button"
                className={currentMode === mode ? 'chip chip-active' : 'chip'}
                onClick={() => onSetCurrentMode(mode)}
              >
                {mode}
              </button>
            ))}
          </div>
          <div className="field-row">
            {(['WHITE', 'BLACK'] as PlayerColor[]).map((color) => (
              <button
                key={color}
                type="button"
                className={userColor === color ? 'chip chip-active' : 'chip'}
                onClick={() => onSetUserColor(color)}
                disabled={currentMode === 'PVP'}
              >
                {color}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="primary-button"
            onClick={() => void onStartGame()}
          >
            Start game
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => void onFlip()}
            disabled={!currentGame}
          >
            Flip board
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => void onUndo()}
            disabled={!currentGame}
          >
            Undo
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => void onResign()}
            disabled={!currentGame}
          >
            Resign
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => void onOfferDraw()}
            disabled={!currentGame}
          >
            Draw
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => void onManualSaveGame()}
            disabled={!currentGame}
          >
            Save session
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => void onExportGame()}
            disabled={!currentGame}
          >
            Export PGN
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => void onExportFenToBox()}
            disabled={!currentGame}
          >
            Export FEN to box
          </button>
        </section>

        <section className="panel stack">
          <h2>Position</h2>
          <div className="kv">
            <span>Turn</span>
            <strong>{currentGame?.sideToMove ?? '-'}</strong>
          </div>
          <div className="kv">
            <span>Result</span>
            <strong>{currentGame?.status.result ?? '*'}</strong>
          </div>
          <div className="kv">
            <span>Status</span>
            <strong>{currentGame?.status.reason ?? 'In progress'}</strong>
          </div>
          <textarea
            className="textarea"
            value={fenInput}
            onChange={(event) => onSetFenInput(event.target.value)}
            placeholder="Paste FEN here"
          />
          <button
            type="button"
            className="secondary-button"
            onClick={() => void onImportFen()}
          >
            Load FEN on board
          </button>
        </section>

        <section className="panel stack">
          <h2>Moves</h2>
          <div className="move-list">
            {currentGame?.history.map((move) => (
              <div key={move.ply} className="move-item">
                <span>{move.ply}.</span>
                <strong>{move.san}</strong>
                <span>{move.uci}</span>
              </div>
            )) ?? <div className="empty-state">No moves yet.</div>}
          </div>
        </section>
      </div>
    </section>
  )
}
