import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { expect, test, _electron as electron } from '@playwright/test'

test.describe('Aftermove Electron flows', () => {
  test('plays, saves, reviews, and shows coach fallback offline', async () => {
    const userDataDir = await mkdtemp(join(tmpdir(), 'aftermove-e2e-'))
    const electronApp = await electron.launch({
      args: ['out/main/index.js'],
      env: {
        ...process.env,
        AFTERMOVE_USER_DATA_DIR: userDataDir
      }
    })

    try {
      const page = await electronApp.firstWindow()

      await expect(
        page.getByText('Play, analyze, review, and improve locally.')
      ).toBeVisible()
      await expect(page.getByText(/Coach offline/i)).toBeVisible()

      await page.getByRole('button', { name: 'Start game' }).click()

      for (const [from, to] of [
        ['f2', 'f3'],
        ['e7', 'e5'],
        ['g2', 'g4'],
        ['d8', 'h4']
      ]) {
        await page.getByRole('button', { name: from }).click()
        await page.getByRole('button', { name: to }).click()
      }

      await expect(page.getByText('Checkmate')).toBeVisible()
      await page.getByRole('button', { name: 'Save session' }).click()
      await page.getByRole('button', { name: 'library' }).click()
      await expect(page.getByText(/PVP · 0-1/).first()).toBeVisible()

      await page.getByRole('button', { name: 'Review' }).first().click()
      await page.getByRole('button', { name: 'Generate review' }).click()
      await expect(page.getByText(/Working: Generating review/i)).toBeVisible()
      await expect(
        page.getByText(/MISTAKE|BLUNDER|GOOD|BEST/i).first()
      ).toBeVisible({ timeout: 60000 })

      await page.getByRole('button', { name: 'Explain selected move' }).click()
      await expect(page.getByText(/classified as/i)).toBeVisible({
        timeout: 30000
      })
    } finally {
      await electronApp.close()
      await rm(userDataDir, { recursive: true, force: true })
    }
  })
})
