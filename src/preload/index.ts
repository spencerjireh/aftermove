import { contextBridge, ipcRenderer } from 'electron'
import type { DesktopApi } from '@shared/types/ipc'
import { IPC_CHANNELS } from '@main/ipc/channels'

const desktopApi: DesktopApi = {
  ping: () => ipcRenderer.invoke(IPC_CHANNELS.ping),
  game: {
    create: (input) => ipcRenderer.invoke(IPC_CHANNELS.gameCreate, input),
    load: (input) => ipcRenderer.invoke(IPC_CHANNELS.gameLoad, input),
    applyMove: (input) => ipcRenderer.invoke(IPC_CHANNELS.gameApplyMove, input),
    undo: (gameId) => ipcRenderer.invoke(IPC_CHANNELS.gameUndo, gameId),
    resign: (gameId) => ipcRenderer.invoke(IPC_CHANNELS.gameResign, gameId),
    offerDraw: (gameId) =>
      ipcRenderer.invoke(IPC_CHANNELS.gameOfferDraw, gameId),
    flip: (gameId) => ipcRenderer.invoke(IPC_CHANNELS.gameFlip, gameId),
    get: (gameId) => ipcRenderer.invoke(IPC_CHANNELS.gameGet, gameId),
    exportPgn: (gameId) =>
      ipcRenderer.invoke(IPC_CHANNELS.gameExportPgn, gameId),
    exportFen: (gameId) =>
      ipcRenderer.invoke(IPC_CHANNELS.gameExportFen, gameId),
    save: (input) => ipcRenderer.invoke(IPC_CHANNELS.gameSave, input)
  },
  engine: {
    analyzePosition: (input) =>
      ipcRenderer.invoke(IPC_CHANNELS.engineAnalyzePosition, input),
    getBestMove: (input) =>
      ipcRenderer.invoke(IPC_CHANNELS.engineGetBestMove, input),
    stop: () => ipcRenderer.invoke(IPC_CHANNELS.engineStop)
  },
  review: {
    generate: (input) => ipcRenderer.invoke(IPC_CHANNELS.reviewGenerate, input),
    getByGameId: (gameId) =>
      ipcRenderer.invoke(IPC_CHANNELS.reviewGetByGameId, gameId)
  },
  coach: {
    status: () => ipcRenderer.invoke(IPC_CHANNELS.coachStatus),
    explainMove: (input) =>
      ipcRenderer.invoke(IPC_CHANNELS.coachExplainMove, input),
    summarizeGame: (input) =>
      ipcRenderer.invoke(IPC_CHANNELS.coachSummarizeGame, input),
    explainOpening: (input) =>
      ipcRenderer.invoke(IPC_CHANNELS.coachExplainOpening, input),
    answerFollowUp: (input) =>
      ipcRenderer.invoke(IPC_CHANNELS.coachAnswerFollowUp, input)
  },
  library: {
    list: (query) => ipcRenderer.invoke(IPC_CHANNELS.libraryList, query),
    get: (gameId) => ipcRenderer.invoke(IPC_CHANNELS.libraryGet, gameId)
  },
  io: {
    importPgnFiles: () => ipcRenderer.invoke(IPC_CHANNELS.ioImportPgnFiles),
    exportGameToPgn: (gameId) =>
      ipcRenderer.invoke(IPC_CHANNELS.ioExportGameToPgn, gameId),
    importFen: (fen, mode) =>
      ipcRenderer.invoke(IPC_CHANNELS.ioImportFen, fen, mode),
    exportPositionToFen: (gameId) =>
      ipcRenderer.invoke(IPC_CHANNELS.ioExportPositionToFen, gameId)
  },
  settings: {
    get: () => ipcRenderer.invoke(IPC_CHANNELS.settingsGet),
    update: (input) => ipcRenderer.invoke(IPC_CHANNELS.settingsUpdate, input)
  }
}

contextBridge.exposeInMainWorld('desktopApi', desktopApi)
