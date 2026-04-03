import type { CoachRuntimeStatus } from '@shared/types/coach'
import type { AppSettings, AppTheme } from '@shared/types/settings'

type SettingsRouteProps = {
  settings: AppSettings | null
  coachStatus: CoachRuntimeStatus | null
  themeOptions: AppTheme[]
  onSetSettings: (settings: AppSettings) => void
  onSaveSettings: () => Promise<void>
}

export const SettingsRoute = ({
  settings,
  coachStatus,
  themeOptions,
  onSetSettings,
  onSaveSettings
}: SettingsRouteProps) => (
  <section className="workspace single-column">
    <section className="panel stack">
      <h2>Settings</h2>
      <p className="muted">Coach runtime: {coachStatus?.detail ?? 'Unknown'}</p>
      <div className="field-row">
        {themeOptions.map((theme) => (
          <button
            key={theme}
            type="button"
            className={settings?.theme === theme ? 'chip chip-active' : 'chip'}
            onClick={() => settings && onSetSettings({ ...settings, theme })}
          >
            {theme}
          </button>
        ))}
      </div>
      <label className="input-label">
        Engine depth
        <input
          className="search-input"
          type="number"
          value={settings?.engineDepth ?? 12}
          onChange={(event) =>
            settings &&
            onSetSettings({
              ...settings,
              engineDepth: Number(event.target.value)
            })
          }
        />
      </label>
      <label className="input-label">
        Engine move time (ms)
        <input
          className="search-input"
          type="number"
          value={settings?.engineMoveTimeMs ?? 400}
          onChange={(event) =>
            settings &&
            onSetSettings({
              ...settings,
              engineMoveTimeMs: Number(event.target.value)
            })
          }
        />
      </label>
      <label className="input-label">
        Review depth
        <input
          className="search-input"
          type="number"
          value={settings?.reviewDepth ?? 10}
          onChange={(event) =>
            settings &&
            onSetSettings({
              ...settings,
              reviewDepth: Number(event.target.value)
            })
          }
        />
      </label>
      <label className="input-label">
        Coach endpoint
        <input
          className="search-input"
          value={settings?.coachEndpoint ?? ''}
          onChange={(event) =>
            settings &&
            onSetSettings({ ...settings, coachEndpoint: event.target.value })
          }
        />
      </label>
      <label className="input-label">
        Coach model
        <input
          className="search-input"
          value={settings?.coachModel ?? ''}
          onChange={(event) =>
            settings &&
            onSetSettings({ ...settings, coachModel: event.target.value })
          }
        />
      </label>
      <button
        type="button"
        className="primary-button"
        onClick={() => void onSaveSettings()}
      >
        Save settings
      </button>
    </section>
  </section>
)
