import { describe, expect, it, vi } from 'vitest'
import { createInMemoryDatabase } from '../../src/main/services/db'
import { GameLibraryService } from '../../src/main/services/GameLibraryService'
import { ImportExportService } from '../../src/main/services/ImportExportService'

const samplePgn = `[Event "Casual Game"]
[White "White"]
[Black "Black"]
[Result "0-1"]

1. f3 e5 2. g4 Qh4# 0-1`

describe('ImportExportService integration', () => {
  it('imports PGN content and skips duplicates', async () => {
    const db = createInMemoryDatabase()
    const library = new GameLibraryService(db)
    const service = new ImportExportService(library, {
      showOpenDialog: vi.fn(),
      showSaveDialog: vi.fn()
    } as never, undefined, undefined, db)

    const first = await service.importPgnContents([
      { fileName: 'sample.pgn', content: samplePgn }
    ])
    const second = await service.importPgnContents([
      { fileName: 'sample.pgn', content: samplePgn }
    ])

    expect(first.importedCount).toBe(1)
    expect(second.skippedCount).toBe(1)
    expect(
      db.prepare('SELECT COUNT(*) AS count FROM import_jobs').get() as {
        count: number
      }
    ).toMatchObject({ count: 2 })
  })

  it('reports invalid PGN failures', async () => {
    const db = createInMemoryDatabase()
    const library = new GameLibraryService(db)
    const service = new ImportExportService(library, {
      showOpenDialog: vi.fn(),
      showSaveDialog: vi.fn()
    } as never, undefined, undefined, db)

    const result = await service.importPgnContents([
      { fileName: 'broken.pgn', content: 'not a valid chess game' }
    ])

    expect(result.failedCount).toBe(1)
    expect(result.items[0]?.status).toBe('FAILED')
  })
})
