import type { MoveCategory, ReviewArtifact } from '@shared/types/review'
import type { EngineScore } from '@shared/types/engine'
import { z } from 'zod'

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

export const moveExplanationSchema = z.object({
  reviewId: z.string(),
  ply: z.number().int().positive(),
  summary: z.string(),
  whyItMatters: z.string(),
  betterIdea: z.string(),
  whatToLearn: z.string(),
  confidence: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional()
})

export type GameSummary = {
  reviewId: string
  overallSummary: string
  keyLessons: string[]
  openingNotes?: string[]
  recurringThemes?: string[]
}

export const gameSummarySchema = z.object({
  reviewId: z.string(),
  overallSummary: z.string(),
  keyLessons: z.array(z.string()),
  openingNotes: z.array(z.string()).optional(),
  recurringThemes: z.array(z.string()).optional()
})

export type OpeningExplanation = {
  openingName?: string | null
  ideas: string[]
  commonMistakes: string[]
  whatToAimFor: string[]
}

export const openingExplanationSchema = z.object({
  openingName: z.string().nullable().optional(),
  ideas: z.array(z.string()),
  commonMistakes: z.array(z.string()),
  whatToAimFor: z.array(z.string())
})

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

export const coachFollowUpAnswerSchema = z.object({
  reviewId: z.string(),
  ply: z.number().int().positive(),
  answer: z.string()
})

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
