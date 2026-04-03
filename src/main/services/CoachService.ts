import { randomUUID } from 'node:crypto'
import { getDb } from '@main/services/db'
import type Database from 'better-sqlite3'
import { z } from 'zod'
import type { ReviewService } from '@main/services/ReviewService'
import type { SettingsStore } from '@main/services/settingsStore'
import type {
  CoachFollowUpAnswer,
  CoachFollowUpInput,
  CoachRuntimeStatus,
  ExplainMoveInput,
  ExplainOpeningInput,
  GameSummary,
  MoveExplanation,
  OpeningExplanation,
  SummarizeGameInput
} from '@shared/types/coach'
import {
  coachFollowUpAnswerSchema,
  gameSummarySchema,
  moveExplanationSchema,
  openingExplanationSchema
} from '@shared/types/coach'

const ollamaTagsSchema = z.object({
  models: z.array(
    z.object({
      name: z.string().optional(),
      model: z.string().optional()
    })
  )
})

export class CoachService {
  constructor(
    private settingsStore: SettingsStore,
    private reviewService: ReviewService,
    private db: Database.Database = getDb(),
    private fetchImpl: typeof fetch = fetch
  ) {}

  async checkRuntime(): Promise<CoachRuntimeStatus> {
    const settings = await this.settingsStore.getSettings()

    try {
      const response = await this.fetchImpl(
        `${settings.coachEndpoint}/api/tags`
      )
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      const body = ollamaTagsSchema.parse(await response.json())
      const availableModels = body.models.flatMap((model) =>
        [model.name, model.model].filter((value): value is string => Boolean(value))
      )
      const modelAvailable = availableModels.includes(settings.coachModel)

      return {
        available: modelAvailable,
        endpoint: settings.coachEndpoint,
        model: settings.coachModel,
        detail: modelAvailable
          ? 'Ollama runtime reachable'
          : `Model ${settings.coachModel} is not available`
      }
    } catch (error) {
      return {
        available: false,
        endpoint: settings.coachEndpoint,
        model: settings.coachModel,
        detail: error instanceof Error ? error.message : 'Runtime unavailable'
      }
    }
  }

  async explainMove(input: ExplainMoveInput): Promise<MoveExplanation> {
    const review = this.getReview(input.reviewId)
    const reviewedMove = review.reviewedMoves.find(
      (move) => move.ply === input.ply
    )
    if (!reviewedMove) {
      throw new Error('Reviewed move not found')
    }

    const fallback: MoveExplanation = {
      reviewId: input.reviewId,
      ply: input.ply,
      summary: `${reviewedMove.san} was classified as ${reviewedMove.category.toLowerCase()}.`,
      whyItMatters: `The evaluation changed by ${reviewedMove.swing} centipawns after this move.`,
      betterIdea: reviewedMove.bestMoveUci
        ? `Engine preferred ${reviewedMove.bestMoveUci}.`
        : 'Engine did not surface a clean alternative.',
      whatToLearn:
        'Compare your move with the engine line and focus on the tactical or positional idea you missed.',
      confidence: 'MEDIUM'
    }

    const structured = await this.generateStructured(
      'move-explanation-v1',
      {
        skillLevel: input.skillLevel,
        move: reviewedMove,
        instruction:
          'Return strict JSON with summary, whyItMatters, betterIdea, whatToLearn, confidence.'
      },
      fallback,
      moveExplanationSchema
    )

    this.storeOutput(
      input.reviewId,
      input.ply,
      'MOVE_EXPLANATION',
      input.skillLevel,
      structured.request,
      structured.response
    )
    return structured.response as MoveExplanation
  }

  async summarizeGame(input: SummarizeGameInput): Promise<GameSummary> {
    const review = this.getReview(input.reviewId)
    const fallback: GameSummary = {
      reviewId: input.reviewId,
      overallSummary: `White blunders: ${review.summaryFacts.totalBlundersWhite}, Black blunders: ${review.summaryFacts.totalBlundersBlack}.`,
      keyLessons: review.turningPoints.slice(0, 3).map((point) => point.title),
      openingNotes: review.openingName
        ? [`Opening: ${review.openingName}`]
        : [],
      recurringThemes: ['Review turning points before studying deeper lines.']
    }

    const structured = await this.generateStructured(
      'game-summary-v1',
      {
        skillLevel: input.skillLevel,
        review,
        instruction:
          'Return strict JSON with overallSummary, keyLessons[], openingNotes[], recurringThemes[].'
      },
      fallback,
      gameSummarySchema
    )

    this.storeOutput(
      input.reviewId,
      null,
      'GAME_SUMMARY',
      input.skillLevel,
      structured.request,
      structured.response
    )
    return structured.response as GameSummary
  }

  async explainOpening(
    input: ExplainOpeningInput
  ): Promise<OpeningExplanation> {
    const review = this.getReview(input.reviewId)
    const fallback: OpeningExplanation = {
      openingName: review.openingName,
      ideas: review.openingName
        ? [`Typical ideas for ${review.openingName}.`]
        : ['Develop pieces and fight for the center.'],
      commonMistakes: ['Do not neglect king safety.'],
      whatToAimFor: ['Coordinate development with a clear pawn structure plan.']
    }

    const structured = await this.generateStructured(
      'opening-explanation-v1',
      {
        skillLevel: input.skillLevel,
        openingName: review.openingName,
        instruction:
          'Return strict JSON with ideas[], commonMistakes[], whatToAimFor[].'
      },
      fallback,
      openingExplanationSchema
    )

    this.storeOutput(
      input.reviewId,
      null,
      'OPENING_EXPLANATION',
      input.skillLevel,
      structured.request,
      structured.response
    )
    return structured.response as OpeningExplanation
  }

  async answerFollowUp(
    input: CoachFollowUpInput
  ): Promise<CoachFollowUpAnswer> {
    const explanation = await this.explainMove({
      reviewId: input.reviewId,
      ply: input.ply,
      skillLevel: input.skillLevel
    })

    const fallback: CoachFollowUpAnswer = {
      reviewId: input.reviewId,
      ply: input.ply,
      answer: `${explanation.summary} ${explanation.betterIdea}`
    }

    const structured = await this.generateStructured(
      'follow-up-v1',
      {
        skillLevel: input.skillLevel,
        question: input.question,
        explanation,
        instruction:
          'Answer the question in one short paragraph grounded in the supplied explanation.'
      },
      fallback,
      coachFollowUpAnswerSchema,
      false
    )

    this.storeOutput(
      input.reviewId,
      input.ply,
      'FOLLOW_UP',
      input.skillLevel,
      structured.request,
      structured.response
    )
    return structured.response as CoachFollowUpAnswer
  }

  private getReview(reviewId: string) {
    const review = this.reviewService.getById(reviewId)
    if (review) {
      return review
    }

    throw new Error('Review not found')
  }

  private async generateStructured<T extends object>(
    promptVersion: string,
    request: Record<string, unknown>,
    fallback: T,
    schema: z.ZodType<T>,
    expectJson = true
  ) {
    const runtime = await this.checkRuntime()
    if (!runtime.available) {
      return { request, response: fallback }
    }

    const settings = await this.settingsStore.getSettings()
    const payload = {
      model: settings.coachModel,
      prompt: JSON.stringify(request, null, 2),
      stream: false,
      format: expectJson ? 'json' : undefined
    }

    try {
      const response = await this.fetchImpl(
        `${settings.coachEndpoint}/api/generate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(20000)
        }
      )

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      const body = (await response.json()) as { response?: string }
      const parsed = body.response
        ? expectJson
          ? schema.parse(JSON.parse(body.response) as unknown)
          : schema.parse({ ...fallback, answer: body.response })
        : fallback

      return {
        request: { ...request, promptVersion },
        response: parsed
      }
    } catch {
      return { request: { ...request, promptVersion }, response: fallback }
    }
  }

  private storeOutput(
    reviewId: string,
    ply: number | null,
    kind: string,
    skillLevel: string,
    request: unknown,
    response: unknown
  ) {
    this.db
      .prepare(
        `INSERT INTO coach_outputs (
          id, review_id, ply_nullable, kind, skill_level, prompt_version,
          request_json, response_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        randomUUID(),
        reviewId,
        ply,
        kind,
        skillLevel,
        'v1',
        JSON.stringify(request),
        JSON.stringify(response),
        new Date().toISOString()
      )
  }
}
