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

  it('skips duplicates even when the original game is older than the top 100 list view', async () => {
    const db = createInMemoryDatabase()
    const library = new GameLibraryService(db)
    const service = new ImportExportService(library, {
      showOpenDialog: vi.fn(),
      showSaveDialog: vi.fn()
    } as never, undefined, undefined, db)

    const first = await service.importPgnContents([
      { fileName: 'sample.pgn', content: samplePgn }
    ])
    const originalGameId = first.items[0]?.gameId

    expect(originalGameId).toBeTruthy()

    db.prepare('UPDATE games SET created_at = ?, updated_at = ? WHERE id = ?').run(
      '2000-01-01T00:00:00.000Z',
      '2000-01-01T00:00:00.000Z',
      originalGameId
    )

    for (let index = 0; index < 101; index += 1) {
      library.saveGame({
        mode: 'ANALYSIS',
        source: 'IMPORTED_PGN',
        result: '*',
        finalFen: '8/8/8/8/8/8/8/8 w - - 0 1',
        pgn: `Game ${index}`,
        whiteName: `White ${index}`,
        blackName: `Black ${index}`
      })
    }

    const duplicate = await service.importPgnContents([
      { fileName: 'sample.pgn', content: samplePgn }
    ])

    expect(duplicate.importedCount).toBe(0)
    expect(duplicate.skippedCount).toBe(1)
    expect(duplicate.items[0]).toMatchObject({
      status: 'SKIPPED',
      gameId: originalGameId
    })
  })
})
