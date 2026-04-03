import { app, BrowserWindow } from 'electron'
import { fileURLToPath } from 'node:url'
import { registerIpc } from '@main/ipc/registerIpc'
import { getAppConfig } from '@main/services/appConfig'
import { settingsStore } from '@main/services/settingsStore'
import { logger } from '@main/utils/logger'

const preloadPath = fileURLToPath(
  new URL('../preload/index.js', import.meta.url)
)
const rendererPath = fileURLToPath(
  new URL('../renderer/index.html', import.meta.url)
)

const createMainWindow = async () => {
  const appConfig = getAppConfig()
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 960,
    minHeight: 680,
    title: appConfig.appName,
    backgroundColor: '#111827',
    show: false,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

  if (appConfig.rendererUrl) {
    await mainWindow.loadURL(appConfig.rendererUrl)
  } else {
    await mainWindow.loadFile(rendererPath)
  }

  return mainWindow
}

const registerProcessErrorHandlers = () => {
  process.on('uncaughtException', (error) => {
    logger.error('Uncaught exception', {
      message: error.message,
      stack: error.stack
    })
  })

  process.on('unhandledRejection', (reason) => {
    logger.error(
      'Unhandled rejection',
      reason instanceof Error
        ? {
            message: reason.message,
            stack: reason.stack,
            code: (reason as Error & { code?: string }).code
          }
        : reason
    )
  })
}

app.whenReady().then(async () => {
  logger.info('Resolved app config', getAppConfig())
  registerProcessErrorHandlers()
  registerIpc()
  await settingsStore.getSettings()
  await createMainWindow()
  logger.info('Application ready')

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createMainWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
