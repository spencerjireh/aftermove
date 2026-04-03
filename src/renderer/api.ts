import type { DesktopApi } from '@shared/types/ipc'

export const getDesktopApi = (): DesktopApi => {
  const testApi = (window as Window & { __CHAISS_TEST_API__?: DesktopApi })
    .__CHAISS_TEST_API__

  if (window.desktopApi) {
    return window.desktopApi
  }

  if (testApi) {
    return testApi
  }

  throw new Error('Desktop API is unavailable')
}
