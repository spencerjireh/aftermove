import type { DesktopApi } from '@shared/types/ipc'

declare global {
  interface Window {
    desktopApi: DesktopApi
    __CHAISS_TEST_API__?: DesktopApi
  }
}

export {}
