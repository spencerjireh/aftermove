import { DEFAULT_SETTINGS } from '@shared/constants/settings'

export type AppTheme = 'system' | 'light' | 'dark'
export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export type AppSettings = {
  theme: AppTheme
  autoSaveGames: boolean
  logLevel: LogLevel
  engineDepth: number
  engineMoveTimeMs: number
  reviewDepth: number
  coachEndpoint: string
  coachModel: string
}

export type SettingsUpdate = Partial<AppSettings>

export const defaultSettings: AppSettings = {
  theme: DEFAULT_SETTINGS.theme,
  autoSaveGames: DEFAULT_SETTINGS.autoSaveGames,
  logLevel: DEFAULT_SETTINGS.logLevel
}
