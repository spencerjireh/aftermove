import { ChessService } from '@main/services/ChessService'
import { CoachService } from '@main/services/CoachService'
import { EngineService } from '@main/services/EngineService'
import { GameLibraryService } from '@main/services/GameLibraryService'
import { ImportExportService } from '@main/services/ImportExportService'
import { ReviewService } from '@main/services/ReviewService'
import { settingsStore } from '@main/services/settingsStore'

export const createServiceContainer = () => {
  const chessService = new ChessService()
  const engineService = new EngineService()
  const gameLibraryService = new GameLibraryService()
  const reviewService = new ReviewService(engineService, gameLibraryService)
  const coachService = new CoachService(settingsStore, reviewService)
  const importExportService = new ImportExportService(gameLibraryService)

  return {
    chessService,
    engineService,
    gameLibraryService,
    reviewService,
    coachService,
    importExportService,
    settingsStore
  }
}

export type ServiceContainer = ReturnType<typeof createServiceContainer>
