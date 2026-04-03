import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@main/ipc/channels'
import type { ServiceContainer } from '@main/services/container'

export const registerEngineIpc = ({ engineService }: ServiceContainer) => {
  ipcMain.handle(
    IPC_CHANNELS.engineAnalyzePosition,
    async (_event, input: unknown) =>
      engineService.analyzePosition(input as never)
  )
  ipcMain.handle(
    IPC_CHANNELS.engineGetBestMove,
    async (_event, input: unknown) => engineService.getBestMove(input as never)
  )
  ipcMain.handle(IPC_CHANNELS.engineStop, async () => engineService.stop())
}
