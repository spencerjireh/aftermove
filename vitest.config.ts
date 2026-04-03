import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts']
  },
  resolve: {
    alias: {
      '@main': new URL('./src/main/', import.meta.url).pathname,
      '@shared': new URL('./src/shared/', import.meta.url).pathname,
      '@renderer': new URL('./src/renderer/', import.meta.url).pathname
    }
  }
})
