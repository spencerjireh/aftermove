import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@main/ipc/channels'
import type { ServiceContainer } from '@main/services/container'
import { logger } from '@main/utils/logger'

export const registerCoreIpc = ({ settingsStore }: ServiceContainer) => {
  ipcMain.handle(IPC_CHANNELS.ping, async () => {
    const response = {
      message: 'pong',
      timestamp: new Date().toISOString()
    }

    logger.info('Handled ping request', response)
    return response
  })

  ipcMain.handle(IPC_CHANNELS.settingsGet, async () =>
    settingsStore.getSettings()
  )

  ipcMain.handle(
    IPC_CHANNELS.settingsUpdate,
    async (_event, input: unknown) => {
      if (!input || typeof input !== 'object') {
        throw new Error('Invalid settings update payload')
      }

      const settings = await settingsStore.updateSettings(input)
      logger.info('Updated settings', settings)
      return settings
    }
  )
}
