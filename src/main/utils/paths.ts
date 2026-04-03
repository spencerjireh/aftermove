import { app } from 'electron'

export const getUserDataPath = () =>
  process.env.AFTERMOVE_USER_DATA_DIR || app.getPath('userData')
