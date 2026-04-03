import type {
  ActiveGame,
  ApplyMoveRequest,
  ApplyMoveResult,
  CreateGameInput,
  GameMode,
  ListGamesQuery,
  LoadGameInput,
  PaginatedGamesResult,
  SaveGameInput
} from '@shared/types/game'
import type { AppSettings, SettingsUpdate } from '@shared/types/settings'
import type {
  EngineAnalyzeRequest,
  EngineAnalysisResult,
  EngineBestMoveRequest,
  EngineBestMoveResult
} from '@shared/types/engine'
import type {
  CoachFollowUpAnswer,
  CoachFollowUpInput,
  CoachRuntimeStatus,
  ExplainMoveInput,
  GameSummary,
  MoveExplanation,
  OpeningExplanation,
  ExplainOpeningInput,
  SummarizeGameInput
} from '@shared/types/coach'
import type {
  GameWithReview,
  ImportJobResult,
  ImportedPositionResult
} from '@shared/types/library'
import type { GenerateReviewInput, ReviewArtifact } from '@shared/types/review'

export type PingResponse = {
  message: string
  timestamp: string
}

export type DesktopApi = {
  ping: () => Promise<PingResponse>
  game: {
    create: (input: CreateGameInput) => Promise<ActiveGame>
    load: (input: LoadGameInput) => Promise<ActiveGame>
    applyMove: (input: ApplyMoveRequest) => Promise<ApplyMoveResult>
    undo: (gameId: string) => Promise<ActiveGame>
    resign: (gameId: string) => Promise<ActiveGame>
    offerDraw: (gameId: string) => Promise<ActiveGame>
    flip: (gameId: string) => Promise<ActiveGame>
    get: (gameId: string) => Promise<ActiveGame | null>
    exportPgn: (gameId: string) => Promise<string>
    exportFen: (gameId: string) => Promise<string>
    save: (input: SaveGameInput) => Promise<{ id: string }>
  }
  engine: {
    analyzePosition: (
      input: EngineAnalyzeRequest
    ) => Promise<EngineAnalysisResult>
    getBestMove: (input: EngineBestMoveRequest) => Promise<EngineBestMoveResult>
    stop: () => Promise<void>
  }
  review: {
    generate: (input: GenerateReviewInput) => Promise<ReviewArtifact>
    getByGameId: (gameId: string) => Promise<ReviewArtifact | null>
  }
  coach: {
    status: () => Promise<CoachRuntimeStatus>
    explainMove: (input: ExplainMoveInput) => Promise<MoveExplanation>
    summarizeGame: (input: SummarizeGameInput) => Promise<GameSummary>
    explainOpening: (input: ExplainOpeningInput) => Promise<OpeningExplanation>
    answerFollowUp: (input: CoachFollowUpInput) => Promise<CoachFollowUpAnswer>
  }
  library: {
    list: (query: ListGamesQuery) => Promise<PaginatedGamesResult>
    get: (gameId: string) => Promise<GameWithReview | null>
  }
  io: {
    importPgnFiles: () => Promise<ImportJobResult>
    exportGameToPgn: (gameId: string) => Promise<void>
    importFen: (fen: string, mode?: GameMode) => Promise<ImportedPositionResult>
    exportPositionToFen: (gameId: string) => Promise<string>
  }
  settings: {
    get: () => Promise<AppSettings>
    update: (input: SettingsUpdate) => Promise<AppSettings>
  }
}
