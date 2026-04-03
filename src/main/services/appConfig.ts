import { app } from 'electron'
import { getUserDataPath } from '@main/utils/paths'

export type AppConfig = {
  appName: string
  isDevelopment: boolean
  rendererUrl?: string
  userDataPath: string
}

export const getAppConfig = (): AppConfig => {
  const appName = app.getName()

  return {
    appName: appName === 'Electron' ? 'Aftermove' : appName,
    isDevelopment: Boolean(process.env.ELECTRON_RENDERER_URL),
    rendererUrl: process.env.ELECTRON_RENDERER_URL,
    userDataPath: getUserDataPath()
  }
}
