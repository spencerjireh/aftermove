import { app } from 'electron'

export const getUserDataPath = () =>
  process.env.CHAISS_USER_DATA_DIR || app.getPath('userData')
