import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, describe, expect, it } from 'vitest'
import { SettingsStore } from '../../src/main/services/settingsStore'
import { defaultSettings } from '../../src/shared/types/settings'

const tempDirs: string[] = []

afterEach(async () => {
  delete process.env.AFTERMOVE_USER_DATA_DIR

  await Promise.all(
    tempDirs.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true })
    )
  )
})

describe('SettingsStore', () => {
  it('uses the full default settings object', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'aftermove-settings-'))
    tempDirs.push(directory)
    process.env.AFTERMOVE_USER_DATA_DIR = directory

    const store = new SettingsStore()

    await expect(store.getSettings()).resolves.toEqual(defaultSettings)
  })

  it('falls back to defaults when persisted settings are invalid', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'aftermove-settings-'))
    tempDirs.push(directory)
    process.env.AFTERMOVE_USER_DATA_DIR = directory

    await writeFile(
      join(directory, 'settings.json'),
      JSON.stringify({ theme: 'system', coachEndpoint: 'not-a-url' }),
      'utf8'
    )

    const store = new SettingsStore()

    await expect(store.getSettings()).resolves.toEqual(defaultSettings)
  })
})
