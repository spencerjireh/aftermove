import type { EngineScore, PrincipalVariation } from '@shared/types/engine'

export type MoveCategory =
  | 'BOOK'
  | 'BEST'
  | 'EXCELLENT'
  | 'GOOD'
  | 'INACCURACY'
  | 'MISTAKE'
  | 'BLUNDER'
  | 'FORCED'
  | 'UNKNOWN'

export type ReviewedMove = {
  ply: number
  san: string
  uci: string
  fenBefore: string
  fenAfter: string
  playedBy: 'WHITE' | 'BLACK'
  evalBefore: EngineScore
  evalAfter: EngineScore
  bestMoveUci?: string | null
  bestMoveSan?: string | null
  bestLine?: PrincipalVariation | null
  category: MoveCategory
  swing: number
  isTurningPoint: boolean
  openingNameAtMove?: string | null
}

export type TurningPoint = {
  ply: number
  category: MoveCategory
  swing: number
  title: string
}

export type ReviewArtifact = {
  id: string
  gameId: string
  analysisPreset: 'FAST' | 'STANDARD' | 'DEEP'
  openingName?: string | null
  reviewedMoves: ReviewedMove[]
  turningPoints: TurningPoint[]
  summaryFacts: {
    whiteAccuracy?: number | null
    blackAccuracy?: number | null
    totalBlundersWhite: number
    totalBlundersBlack: number
    totalMistakesWhite: number
    totalMistakesBlack: number
  }
  createdAt: string
  updatedAt: string
}

export type GenerateReviewInput = {
  gameId: string
  preset?: 'FAST' | 'STANDARD' | 'DEEP'
  depth?: number
}
