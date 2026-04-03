import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import {
  defaultSettings,
  type AppSettings,
  type SettingsUpdate
} from '@shared/types/settings'
import { logger } from '@main/utils/logger'
import { getUserDataPath } from '@main/utils/paths'

const SETTINGS_FILE_NAME = 'settings.json'

const isAppSettings = (value: unknown): value is Partial<AppSettings> => {
  if (!value || typeof value !== 'object') {
    return false
  }

  return true
}

export class SettingsStore {
  private cache: AppSettings | null = null

  private getFilePath() {
    return join(getUserDataPath(), SETTINGS_FILE_NAME)
  }

  async getSettings(): Promise<AppSettings> {
    if (this.cache) {
      return this.cache
    }

    try {
      const fileContent = await readFile(this.getFilePath(), 'utf8')
      const parsed = JSON.parse(fileContent) as unknown

      this.cache = isAppSettings(parsed)
        ? { ...defaultSettings, ...parsed }
        : defaultSettings
    } catch (error) {
      this.cache = defaultSettings
      logger.info('Using default settings', {
        reason: error instanceof Error ? error.message : 'unknown'
      })
      await this.persist(this.cache)
    }

    return this.cache
  }

  async updateSettings(input: SettingsUpdate): Promise<AppSettings> {
    const nextSettings = {
      ...(await this.getSettings()),
      ...input
    }

    this.cache = nextSettings
    await this.persist(nextSettings)
    return nextSettings
  }

  private async persist(settings: AppSettings) {
    const filePath = this.getFilePath()
    await mkdir(dirname(filePath), { recursive: true })
    await writeFile(filePath, JSON.stringify(settings, null, 2), 'utf8')
  }
}

export const settingsStore = new SettingsStore()
