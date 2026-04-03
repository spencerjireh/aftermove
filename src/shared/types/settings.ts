import { DEFAULT_SETTINGS } from '@shared/constants/settings'
import { z } from 'zod'

export type AppTheme = 'system' | 'light' | 'dark'
export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export const appSettingsSchema = z.object({
  theme: z.enum(['system', 'light', 'dark']),
  autoSaveGames: z.boolean(),
  logLevel: z.enum(['debug', 'info', 'warn', 'error']),
  engineDepth: z.number().int().min(1).max(30),
  engineMoveTimeMs: z.number().int().min(50).max(60_000),
  reviewDepth: z.number().int().min(1).max(30),
  coachEndpoint: z.string().url(),
  coachModel: z.string().trim().min(1)
})

export type AppSettings = z.infer<typeof appSettingsSchema>

export type SettingsUpdate = Partial<AppSettings>

export const defaultSettings: AppSettings = appSettingsSchema.parse({
  ...DEFAULT_SETTINGS
})
