import { describe, expect, it } from 'vitest'
import { createInMemoryDatabase } from '../../src/main/services/db'
import { GameLibraryService } from '../../src/main/services/GameLibraryService'

describe('GameLibraryService integration', () => {
  it('saves, lists, and retrieves games', () => {
    const db = createInMemoryDatabase()
    const service = new GameLibraryService(db)

    const saved = service.saveGame({
      mode: 'PVP',
      source: 'LOCAL_PLAY',
      result: '1-0',
      finalFen: '8/8/8/8/8/8/8/8 w - - 0 1',
      pgn: '1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0',
      whiteName: 'White',
      blackName: 'Black'
    })

    const listed = service.listGames({
      mode: 'ALL',
      result: 'ALL',
      source: 'ALL',
      reviewed: 'ALL'
    })

    expect(listed.total).toBe(1)
    expect(listed.items[0]?.id).toBe(saved.id)
    expect(service.getGame(saved.id)?.pgn).toContain('Qxf7#')
  })
})
