import type { ListGamesQuery, SavedGameRecord } from '@shared/types/game'
import type { ImportJobResult } from '@shared/types/library'

type LibraryRouteProps = {
  library: SavedGameRecord[]
  query: ListGamesQuery
  importReport: ImportJobResult | null
  onSetQuery: (query: ListGamesQuery) => void
  onImportPgnFiles: () => Promise<void>
  onRefreshLibrary: () => Promise<void>
  onOpenAnalysis: (gameId: string) => Promise<void>
  onOpenReview: (gameId: string) => Promise<void>
  onExport: (gameId: string) => Promise<void>
}

const modeOptions: Array<ListGamesQuery['mode']> = ['ALL', 'PVP', 'PVC', 'CVC', 'ANALYSIS']
const resultOptions: Array<ListGamesQuery['result']> = [
  'ALL',
  '*',
  '1-0',
  '0-1',
  '1/2-1/2'
]
const sourceOptions: Array<ListGamesQuery['source']> = [
  'ALL',
  'LOCAL_PLAY',
  'IMPORTED_PGN',
  'IMPORTED_FEN'
]
const reviewedOptions: Array<ListGamesQuery['reviewed']> = ['ALL', 'YES', 'NO']

export const LibraryRoute = ({
  library,
  query,
  importReport,
  onSetQuery,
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
            value={query.search ?? ''}
            onChange={(event) =>
              onSetQuery({ ...query, search: event.target.value || undefined })
            }
            placeholder="Search players or opening"
          />
          <select
            className="select"
            value={query.mode ?? 'ALL'}
            onChange={(event) =>
              onSetQuery({
                ...query,
                mode: event.target.value as ListGamesQuery['mode']
              })
            }
          >
            {modeOptions.map((mode) => (
              <option key={mode} value={mode}>
                {mode}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={query.result ?? 'ALL'}
            onChange={(event) =>
              onSetQuery({
                ...query,
                result: event.target.value as ListGamesQuery['result']
              })
            }
          >
            {resultOptions.map((result) => (
              <option key={result} value={result}>
                {result}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={query.source ?? 'ALL'}
            onChange={(event) =>
              onSetQuery({
                ...query,
                source: event.target.value as ListGamesQuery['source']
              })
            }
          >
            {sourceOptions.map((source) => (
              <option key={source} value={source}>
                {source}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={query.reviewed ?? 'ALL'}
            onChange={(event) =>
              onSetQuery({
                ...query,
                reviewed: event.target.value as ListGamesQuery['reviewed']
              })
            }
          >
            {reviewedOptions.map((reviewed) => (
              <option key={reviewed} value={reviewed}>
                {reviewed}
              </option>
            ))}
          </select>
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
