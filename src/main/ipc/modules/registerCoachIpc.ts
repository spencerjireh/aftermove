import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@main/ipc/channels'
import type { ServiceContainer } from '@main/services/container'

export const registerCoachIpc = ({ coachService }: ServiceContainer) => {
  ipcMain.handle(IPC_CHANNELS.coachStatus, async () =>
    coachService.checkRuntime()
  )
  ipcMain.handle(
    IPC_CHANNELS.coachExplainMove,
    async (_event, input: unknown) => coachService.explainMove(input as never)
  )
  ipcMain.handle(
    IPC_CHANNELS.coachSummarizeGame,
    async (_event, input: unknown) => coachService.summarizeGame(input as never)
  )
  ipcMain.handle(
    IPC_CHANNELS.coachExplainOpening,
    async (_event, input: unknown) =>
      coachService.explainOpening(input as never)
  )
  ipcMain.handle(
    IPC_CHANNELS.coachAnswerFollowUp,
    async (_event, input: unknown) =>
      coachService.answerFollowUp(input as never)
  )
}
