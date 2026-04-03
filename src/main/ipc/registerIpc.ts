import { registerCoachIpc } from '@main/ipc/modules/registerCoachIpc'
import { registerCoreIpc } from '@main/ipc/modules/registerCoreIpc'
import { registerEngineIpc } from '@main/ipc/modules/registerEngineIpc'
import { registerGameIpc } from '@main/ipc/modules/registerGameIpc'
import { registerIoIpc } from '@main/ipc/modules/registerIoIpc'
import { registerLibraryIpc } from '@main/ipc/modules/registerLibraryIpc'
import { registerReviewIpc } from '@main/ipc/modules/registerReviewIpc'
import { createServiceContainer } from '@main/services/container'

export const registerIpc = () => {
  const services = createServiceContainer()

  registerCoreIpc(services)
  registerGameIpc(services)
  registerEngineIpc(services)
  registerLibraryIpc(services)
  registerReviewIpc(services)
  registerCoachIpc(services)
  registerIoIpc(services)
}
