import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@main/ipc/channels'
import type { ServiceContainer } from '@main/services/container'

export const registerLibraryIpc = ({
  gameLibraryService
}: ServiceContainer) => {
  ipcMain.handle(IPC_CHANNELS.libraryList, async (_event, query: unknown) =>
    gameLibraryService.listGames(query as never)
  )
  ipcMain.handle(IPC_CHANNELS.libraryGet, async (_event, gameId: string) =>
    gameLibraryService.getGameWithReview(gameId)
  )
}
