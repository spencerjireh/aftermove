import { ChessBoard } from '@renderer/components/ChessBoard'
import { evalPercent, type AnalysisPosition } from '@renderer/utils/game'
import type { EngineAnalysisResult } from '@shared/types/engine'
import type { SavedGameRecord } from '@shared/types/game'

type AnalysisRouteProps = {
  library: SavedGameRecord[]
  analysisGame: SavedGameRecord | null
  analysisPositions: AnalysisPosition[]
  analysisPly: number
  analysis: EngineAnalysisResult | null
  isAnalyzing: boolean
  onOpenLibraryGame: (gameId: string) => Promise<void>
  onSetAnalysisPly: (value: number) => void
  onAnalyzeCurrentPosition: () => Promise<void>
  onCancelAnalysis: () => Promise<void>
}

export const AnalysisRoute = ({
  library,
  analysisGame,
  analysisPositions,
  analysisPly,
  analysis,
  isAnalyzing,
  onOpenLibraryGame,
  onSetAnalysisPly,
  onAnalyzeCurrentPosition,
  onCancelAnalysis
}: AnalysisRouteProps) => {
  const currentAnalysisPosition = analysisPositions[analysisPly] ?? null
  const hasPositions = analysisPositions.length > 0

  return (
    <section className="workspace">
      <div className="board-column">
        <section className="panel stack">
          <div className="row-between">
            <h2>Analysis Board</h2>
            <div className="field-row">
              <button
                type="button"
                className="secondary-button"
                onClick={() => onSetAnalysisPly(Math.max(0, analysisPly - 1))}
                disabled={!hasPositions || analysisPly === 0}
              >
                Prev
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  onSetAnalysisPly(
                    Math.min(analysisPositions.length - 1, analysisPly + 1)
                  )
                }
                disabled={
                  !hasPositions || analysisPly >= analysisPositions.length - 1
                }
              >
                Next
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={() => void onAnalyzeCurrentPosition()}
                disabled={!currentAnalysisPosition || isAnalyzing}
              >
                {isAnalyzing ? 'Analyzing...' : 'Analyze'}
              </button>
              {isAnalyzing ? (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => void onCancelAnalysis()}
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </div>
          {currentAnalysisPosition ? (
            <ChessBoard
              board={currentAnalysisPosition.board}
              orientation="WHITE"
              selectedSquare={null}
              legalTargets={[]}
              onSquareClick={() => undefined}
              onPieceDragStart={() => undefined}
              onPieceDrop={() => undefined}
            />
          ) : (
            <div className="empty-state">
              Pick a saved game from the library.
            </div>
          )}
        </section>
      </div>
      <div className="sidebar">
        <section className="panel stack">
          <h2>Loaded Game</h2>
          <select
            className="select"
            value={analysisGame?.id ?? ''}
            onChange={(event) => void onOpenLibraryGame(event.target.value)}
          >
            <option value="">Select a saved game</option>
            {library.map((game) => (
              <option key={game.id} value={game.id}>
                {game.whiteName ?? 'White'} vs {game.blackName ?? 'Black'}
              </option>
            ))}
          </select>
          <div className="move-strip">
            {analysisPositions.map((position) => (
              <button
                key={`${position.ply}-${position.label}`}
                type="button"
                className={
                  analysisPly === position.ply
                    ? 'move-chip active'
                    : 'move-chip'
                }
                onClick={() => onSetAnalysisPly(position.ply)}
              >
                {position.label}
              </button>
            ))}
          </div>
        </section>
        <section className="panel stack">
          <h2>Engine Output</h2>
          <div className="eval-bar">
            <div
              className="eval-fill"
              style={{ height: `${evalPercent(analysis)}%` }}
            />
          </div>
          <div className="kv">
            <span>Depth</span>
            <strong>{analysis?.depth ?? '-'}</strong>
          </div>
          <div className="kv">
            <span>Score</span>
            <strong>
              {analysis
                ? `${analysis.score.type} ${analysis.score.value}`
                : '-'}
            </strong>
          </div>
          <div className="kv">
            <span>Best move</span>
            <strong>{analysis?.bestMoveUci ?? '-'}</strong>
          </div>
          <p className="muted">
            PV:{' '}
            {analysis?.pv.movesUci.join(' ') ||
              'Run analysis for this position.'}
          </p>
        </section>
      </div>
    </section>
  )
}
