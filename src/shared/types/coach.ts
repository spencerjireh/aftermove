import type { MoveCategory, ReviewArtifact } from '@shared/types/review'
import type { EngineScore } from '@shared/types/engine'

export type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'

export type CoachRuntimeStatus = {
  available: boolean
  endpoint: string
  model: string
  detail: string
}

export type MoveExplanation = {
  reviewId: string
  ply: number
  summary: string
  whyItMatters: string
  betterIdea: string
  whatToLearn: string
  confidence?: 'LOW' | 'MEDIUM' | 'HIGH'
}

export type GameSummary = {
  reviewId: string
  overallSummary: string
  keyLessons: string[]
  openingNotes?: string[]
  recurringThemes?: string[]
}

export type OpeningExplanation = {
  openingName?: string | null
  ideas: string[]
  commonMistakes: string[]
  whatToAimFor: string[]
}

export type ExplainMoveInput = {
  reviewId: string
  ply: number
  skillLevel: SkillLevel
}

export type SummarizeGameInput = {
  reviewId: string
  skillLevel: SkillLevel
}

export type ExplainOpeningInput = {
  reviewId: string
  skillLevel: SkillLevel
}

export type CoachFollowUpInput = {
  reviewId: string
  ply: number
  skillLevel: SkillLevel
  question: string
}

export type CoachFollowUpAnswer = {
  reviewId: string
  ply: number
  answer: string
}

export type MoveExplanationPrompt = {
  skillLevel: SkillLevel
  openingName?: string | null
  playedMove: string
  bestMove: string
  category: MoveCategory
  evalBefore: EngineScore
  evalAfter: EngineScore
  bestLine: string[]
  positionSummary: string
  instruction: string
}

export type ReviewContext = {
  review: ReviewArtifact
}
