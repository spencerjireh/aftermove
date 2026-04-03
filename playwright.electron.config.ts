import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: /electron-app\.spec\.ts/,
  timeout: 120000,
  expect: {
    timeout: 10000
  },
  use: {
    trace: 'on-first-retry'
  }
})
