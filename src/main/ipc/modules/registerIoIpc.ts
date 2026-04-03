import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@main/ipc/channels'
import type { ServiceContainer } from '@main/services/container'

export const registerIoIpc = ({
  chessService,
  gameLibraryService,
  importExportService
}: ServiceContainer) => {
  ipcMain.handle(IPC_CHANNELS.ioImportPgnFiles, async () =>
    importExportService.importPgnFiles()
  )
  ipcMain.handle(
    IPC_CHANNELS.ioExportGameToPgn,
    async (_event, gameId: string) => {
      const stored = gameLibraryService.getGame(gameId)
      if (stored) {
        await importExportService.exportGameToPgn(gameId, stored.pgn)
        return
      }

      await importExportService.exportGameToPgn(
        gameId,
        chessService.exportPgn(gameId)
      )
    }
  )
  ipcMain.handle(
    IPC_CHANNELS.ioImportFen,
    async (_event, fen: string, mode?: unknown) =>
      importExportService.importFen(fen, mode as never)
  )
  ipcMain.handle(
    IPC_CHANNELS.ioExportPositionToFen,
    async (_event, gameId: string) => chessService.exportFen(gameId)
  )
}
