import type { SavedGameRecord } from '@shared/types/game'
import type { ImportJobResult } from '@shared/types/library'

type LibraryRouteProps = {
  library: SavedGameRecord[]
  search: string
  importReport: ImportJobResult | null
  onSetSearch: (value: string) => void
  onImportPgnFiles: () => Promise<void>
  onRefreshLibrary: () => Promise<void>
  onOpenAnalysis: (gameId: string) => Promise<void>
  onOpenReview: (gameId: string) => Promise<void>
  onExport: (gameId: string) => Promise<void>
}

export const LibraryRoute = ({
  library,
  search,
  importReport,
  onSetSearch,
  onImportPgnFiles,
  onRefreshLibrary,
  onOpenAnalysis,
  onOpenReview,
  onExport
}: LibraryRouteProps) => (
  <section className="workspace single-column">
    <section className="panel stack">
      <div className="row-between">
        <h2>Game Library</h2>
        <div className="field-row">
          <button
            type="button"
            className="primary-button"
            onClick={() => void onImportPgnFiles()}
          >
            Import PGN
          </button>
          <input
            className="search-input"
            value={search}
            onChange={(event) => onSetSearch(event.target.value)}
            placeholder="Search players or opening"
          />
          <button
            type="button"
            className="secondary-button"
            onClick={() => void onRefreshLibrary()}
          >
            Refresh
          </button>
        </div>
      </div>
      {importReport ? (
        <div className="import-summary">
          Imported {importReport.importedCount}, skipped{' '}
          {importReport.skippedCount}, failed {importReport.failedCount}
        </div>
      ) : null}
      <div className="library-list">
        {library.map((game) => (
          <article key={game.id} className="library-card">
            <div>
              <h3>
                {game.whiteName ?? 'White'} vs {game.blackName ?? 'Black'}
              </h3>
              <p>
                {game.mode} · {game.result} ·{' '}
                {game.openingName ?? 'No opening label'}
              </p>
            </div>
            <div className="field-row">
              <button
                type="button"
                className="secondary-button"
                onClick={() => void onOpenAnalysis(game.id)}
              >
                Analyze
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => void onOpenReview(game.id)}
              >
                Review
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => void onExport(game.id)}
              >
                Export
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  </section>
)
