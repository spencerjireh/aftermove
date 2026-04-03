import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@main/ipc/channels'
import type { ServiceContainer } from '@main/services/container'

const persistFinishedGame = async (
  gameId: string,
  { chessService, gameLibraryService, settingsStore }: ServiceContainer
) => {
  const settings = await settingsStore.getSettings()
  const game = chessService.get(gameId)

  if (!game || !settings.autoSaveGames || !game.status.isGameOver) {
    return
  }

  const saved = gameLibraryService.saveGame(
    chessService.getSnapshotForPersistence(gameId)
  )
  chessService.markSaved(gameId, saved.id)
}

export const registerGameIpc = (services: ServiceContainer) => {
  const { chessService, gameLibraryService } = services

  ipcMain.handle(IPC_CHANNELS.gameCreate, async (_event, input: unknown) =>
    chessService.createGame(input as never)
  )
  ipcMain.handle(IPC_CHANNELS.gameLoad, async (_event, input: unknown) =>
    chessService.load(input as never)
  )
  ipcMain.handle(IPC_CHANNELS.gameGet, async (_event, gameId: string) =>
    chessService.get(gameId)
  )
  ipcMain.handle(IPC_CHANNELS.gameApplyMove, async (_event, input: unknown) => {
    const result = chessService.applyMove(input as never)
    await persistFinishedGame(result.game.id, services)
    return result
  })
  ipcMain.handle(IPC_CHANNELS.gameUndo, async (_event, gameId: string) =>
    chessService.undoMove(gameId)
  )
  ipcMain.handle(IPC_CHANNELS.gameResign, async (_event, gameId: string) => {
    const game = chessService.resign(gameId)
    await persistFinishedGame(gameId, services)
    return game
  })
  ipcMain.handle(IPC_CHANNELS.gameOfferDraw, async (_event, gameId: string) => {
    const game = chessService.offerDraw(gameId)
    await persistFinishedGame(gameId, services)
    return game
  })
  ipcMain.handle(IPC_CHANNELS.gameFlip, async (_event, gameId: string) =>
    chessService.flip(gameId)
  )
  ipcMain.handle(IPC_CHANNELS.gameExportPgn, async (_event, gameId: string) =>
    chessService.exportPgn(gameId)
  )
  ipcMain.handle(IPC_CHANNELS.gameExportFen, async (_event, gameId: string) =>
    chessService.exportFen(gameId)
  )
  ipcMain.handle(IPC_CHANNELS.gameSave, async (_event, gameId: string) => {
    const saved = gameLibraryService.saveGame(
      chessService.getSnapshotForPersistence(gameId)
    )
    chessService.markSaved(gameId, saved.id)
    return { id: saved.id }
  })
}
