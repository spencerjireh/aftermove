import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@main/ipc/channels'
import type { ServiceContainer } from '@main/services/container'

export const registerReviewIpc = ({ reviewService }: ServiceContainer) => {
  ipcMain.handle(IPC_CHANNELS.reviewGenerate, async (_event, input: unknown) =>
    reviewService.generateReview(input as never)
  )
  ipcMain.handle(
    IPC_CHANNELS.reviewGetByGameId,
    async (_event, gameId: string) => reviewService.getByGameId(gameId)
  )
}
