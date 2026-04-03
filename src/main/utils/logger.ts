import { mkdir, appendFile } from 'node:fs/promises'
import { join } from 'node:path'
import { app } from 'electron'
import { getUserDataPath } from '@main/utils/paths'

type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR'

const getLogFilePath = () => join(getUserDataPath(), 'logs', 'main.log')

const writeLog = async (level: LogLevel, message: string, meta?: unknown) => {
  const line = `${new Date().toISOString()} [${level}] ${message}${meta === undefined ? '' : ` ${JSON.stringify(meta)}`}\n`

  console[level === 'ERROR' ? 'error' : level === 'WARN' ? 'warn' : 'log'](
    line.trim()
  )

  if (!app?.isReady?.()) {
    return
  }

  const filePath = getLogFilePath()
  await mkdir(join(getUserDataPath(), 'logs'), { recursive: true })
  await appendFile(filePath, line, 'utf8')
}

export const logger = {
  debug: (message: string, meta?: unknown) =>
    void writeLog('DEBUG', message, meta),
  info: (message: string, meta?: unknown) =>
    void writeLog('INFO', message, meta),
  warn: (message: string, meta?: unknown) =>
    void writeLog('WARN', message, meta),
  error: (message: string, meta?: unknown) =>
    void writeLog('ERROR', message, meta)
}
