import type { SavedGameRecord } from '@shared/types/game'
import type { ReviewArtifact } from '@shared/types/review'

export type ImportJobItem = {
  fileName: string
  status: 'IMPORTED' | 'SKIPPED' | 'FAILED'
  reason?: string
  gameId?: string
}

export type ImportJobResult = {
  id: string
  importedCount: number
  skippedCount: number
  failedCount: number
  items: ImportJobItem[]
}

export type ImportedPositionResult = {
  fen: string
}

export type GameWithReview = {
  game: SavedGameRecord
  review: ReviewArtifact | null
}
