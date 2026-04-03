import type { BoardSquareState, PlayerColor } from '@shared/types/game'

const pieceGlyphs: Record<string, string> = {
  wp: '♙',
  wn: '♘',
  wb: '♗',
  wr: '♖',
  wq: '♕',
  wk: '♔',
  bp: '♟',
  bn: '♞',
  bb: '♝',
  br: '♜',
  bq: '♛',
  bk: '♚'
}

type ChessBoardProps = {
  board: BoardSquareState[]
  orientation: PlayerColor
  selectedSquare: string | null
  legalTargets: string[]
  onSquareClick: (square: string) => void
  onPieceDragStart: (square: string) => void
  onPieceDrop: (square: string) => void
}

export const ChessBoard = ({
  board,
  orientation,
  selectedSquare,
  legalTargets,
  onSquareClick,
  onPieceDragStart,
  onPieceDrop
}: ChessBoardProps) => {
  const orientedBoard = [...board]
  if (orientation === 'BLACK') {
    orientedBoard.reverse()
  }

  return (
    <div className="board" role="grid" aria-label="Chess board">
      {orientedBoard.map((square) => {
        const fileIndex = square.square.charCodeAt(0) - 'a'.charCodeAt(0)
        const rankIndex = Number(square.square[1]) - 1
        const isLight = (fileIndex + rankIndex) % 2 === 0
        const pieceKey = square.piece
          ? `${square.piece.color}${square.piece.type}`
          : null

        return (
          <button
            key={square.square}
            type="button"
            aria-label={square.square}
            className={[
              'board-square',
              isLight ? 'board-square-light' : 'board-square-dark',
              selectedSquare === square.square ? 'board-square-selected' : '',
              legalTargets.includes(square.square) ? 'board-square-target' : ''
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => onSquareClick(square.square)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => onPieceDrop(square.square)}
          >
            <span className="board-coordinate">{square.square}</span>
            {pieceKey ? (
              <span
                className="board-piece"
                draggable
                onDragStart={() => onPieceDragStart(square.square)}
              >
                {pieceGlyphs[pieceKey]}
              </span>
            ) : legalTargets.includes(square.square) ? (
              <span className="board-dot" />
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
