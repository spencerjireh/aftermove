# Chess Coach Desktop App — Implementation Backlog and Repo Plan

> Historical roadmap note
>
> This file is the original implementation plan and should be treated as planning context rather than the live source of truth.
>
> For current implementation status, v1 blockers, and recommended next work, see `docs/current-state.md`.

## 1. Purpose

This document defines:

- delivery phases
- priority order
- module boundaries
- repository layout
- interface contracts
- data shapes
- acceptance criteria
- execution notes and risk controls

The target is a fully offline Electron desktop chess application with:
- local play modes
- Stockfish-backed analysis
- local LLM-assisted coaching
- persistent local storage
- PGN/FEN import/export
- review-first product workflow

## 2. Delivery Strategy

Build the product in vertical slices, not horizontal infrastructure-only work.

Each phase should leave the app in a runnable state.

Priority order:
1. Make chess play work reliably.
2. Make engine analysis work reliably.
3. Persist games and metadata.
4. Build the post-game review pipeline.
5. Add LLM coaching on top of structured review outputs.
6. Harden import/export and polish workflows.

The coding agent should prefer correctness, determinism, and simple interfaces over premature extensibility.

## 3. Execution Phases

## Phase 0 — Repo bootstrap and runtime skeleton [done]

### Goal
Create a runnable Electron + React + TypeScript application with clear boundaries between renderer, preload, and backend services.

### Required outputs
- Electron app boots locally.
- One main window opens.
- Preload bridge is present.
- Renderer can call a minimal IPC method.
- Logging and error handling baseline exists.
- Basic settings persistence exists.

### Tasks
- Initialize monorepo or single-repo app structure.
- Configure TypeScript for main, preload, renderer, and shared code.
- Set up linting and formatting.
- Add basic app config and environment handling.
- Add application-level logger.
- Add unhandled exception / rejection capture.
- Add minimal settings store.

### Acceptance criteria
- `npm run dev` launches the desktop app.
- Renderer can successfully call `ping()` or equivalent through preload.
- No direct Node access is exposed to the renderer.

## Phase 1 — Chess core and playable board [done]

### Goal
Ship a reliable playable local chess UI before engine or LLM complexity.

### Required outputs
- Interactive board.
- Legal move enforcement.
- Move list.
- Basic game controls.
- New game flow.
- Support for PvP.

### Tasks
- Integrate a chess rules library such as `chess.js`.
- Build board state store.
- Implement move input by click and drag.
- Implement promotion UI.
- Track SAN, FEN, PGN, move number, side to move.
- Detect game termination states.
- Add board flip.
- Add reset / resign / draw handling baseline.
- Add clocks with simple local timers.

### Acceptance criteria
- A complete local PvP game can be played from start to finish.
- Only legal moves are accepted.
- Move history is correct.
- PGN can be generated from the finished game.

## Phase 2 — Engine integration and PvC / CvC [done]

### Goal
Integrate Stockfish as the sole engine and support engine-driven play and analysis.

### Required outputs
- Engine process manager.
- UCI command pipeline.
- Best move retrieval.
- Position evaluation.
- PvC mode.
- CvC mode.

### Tasks
- Package or load Stockfish binary per platform.
- Implement `EngineService` with lifecycle management.
- Implement UCI startup handshake.
- Implement option setting and readiness checks.
- Implement `position fen ...` and `go ...` calls.
- Implement `bestmove` parsing.
- Implement `info` parsing for depth, score, nodes, PV.
- Add strength presets.
- Add engine move execution to gameplay flows.
- Add engine-vs-engine scheduling loop.

### Acceptance criteria
- User can play against Stockfish.
- App can run computer vs computer without UI deadlock.
- Current position evaluation can be requested and displayed.
- Engine process can recover cleanly from game resets.

## Phase 3 — Persistence and game library [done]

### Goal
Introduce durable storage and treat games as first-class records.

### Required outputs
- SQLite database.
- Schema migrations.
- Saved game records.
- Basic library UI.
- Search/sort/filter baseline.

### Tasks
- Add SQLite setup.
- Create migration system.
- Create core tables for games, moves, reviews, settings, imports.
- Persist finished games automatically.
- Support manual save for incomplete analysis sessions.
- Build game list screen.
- Add filters by result, mode, color, source, reviewed status.
- Add open/replay flow from saved games.

### Acceptance criteria
- Finished games persist across app restarts.
- Imported and played games coexist in one library.
- A stored game can be reopened and replayed.

## Phase 4 — Import/export and external PGN ingestion [done]

### Goal
Allow the app to become the user’s analysis home for existing games.

### Required outputs
- PGN import.
- PGN export.
- FEN import/export.
- Duplicate-handling strategy.
- Import job reporting.

### Tasks
- Implement file picker integration.
- Parse one or many PGN files.
- Extract headers and normalize metadata.
- Validate move legality on import.
- Support import from Chess.com-exported PGN if structurally compatible.
- Create import result summary: imported, skipped, failed.
- Implement export for single game and selected games.
- Implement board load from FEN.
- Implement export current position to FEN.

### Acceptance criteria
- User can import existing PGN files into the library.
- Invalid PGN fails gracefully with a useful error.
- Exported PGN round-trips correctly.

## Phase 5 — Analysis board and engine analysis UI [done]

### Goal
Expose engine functionality in a study-oriented workflow.

### Required outputs
- Analysis board mode.
- Live evaluation requests.
- PV display.
- Step-through review.
- Position re-analysis.

### Tasks
- Create dedicated analysis route/screen.
- Support loading from saved game or ad hoc FEN.
- Add eval bar.
- Add best move and principal variation panel.
- Add line stepping and board sync.
- Add on-demand depth/time analysis controls.
- Add engine busy/cancel states.
- Add annotation shell for future review overlays.

### Acceptance criteria
- User can load any position and request analysis.
- User can step through moves of a stored game and inspect engine output by move.

## Phase 6 — Post-game review pipeline [done]

### Goal
Turn raw engine output into structured review artifacts.

### Required outputs
- Move-by-move engine analysis pipeline.
- Move classifications.
- Turning point detection.
- Review summary data.
- Review persistence.

### Tasks
- Define analysis depth/time presets for review.
- Analyze every half-move or selected move windows.
- Compute eval-before and eval-after deltas.
- Classify moves into categories such as best, excellent, good, inaccuracy, mistake, blunder, forced, book.
- Identify top turning points.
- Detect opening name where possible.
- Generate review-ready structured JSON for the entire game.
- Persist review artifacts separately from raw game records.

### Acceptance criteria
- Completed game can be reviewed into a stable structured artifact.
- Top mistakes and best alternatives are visible.
- Review can be reopened later without rerunning analysis unless requested.

## Phase 7 — Local LLM coach integration [done]

### Goal
Add local natural-language coaching on top of structured engine outputs.

### Required outputs
- Local runtime connectivity check.
- Structured prompt pipeline.
- Explanations for review items.
- Post-game summary.
- Bounded follow-up questions.
- Opening coaching explanations.

### Tasks
- Add `CoachService` with Ollama-compatible HTTP client.
- Add runtime health check and model availability detection.
- Define prompt templates for:
  - move explanation
  - alternative move explanation
  - post-game summary
  - opening explanation
  - bounded follow-up response
- Force structured output where feasible.
- Add per-request timeout and cancellation.
- Store generated explanations.
- Add fallback messaging when LLM is unavailable.

### Acceptance criteria
- User can request an explanation for a reviewed move entirely offline.
- Coach responses are grounded in engine-provided structured context.
- Core review workflow still works when no LLM is available.

## Phase 8 — Hardening and v1 polish [done]

### Goal
Make the app robust enough for regular use.

### Required outputs
- Better error handling.
- Recovery flows.
- Performance tuning.
- Packaging baseline.
- Test coverage for critical paths.

### Tasks
- Optimize long-running analysis jobs.
- Prevent renderer blocking on analysis.
- Add progress UI for imports and review generation.
- Add database backup/export strategy.
- Add packaging for Windows and macOS if feasible.
- Add smoke tests and service-level unit tests.
- Harden migrations and settings handling.

### Acceptance criteria
- Long analysis runs do not freeze the app.
- A broken model runtime or engine process produces recoverable UI errors.
- Dev and packaged builds both work for core flows.

## 4. v1 Required / Optional / Later

## Required for v1
- PvP, PvC, CvC
- Analysis board
- Stockfish integration via UCI
- Game clocks
- PGN/FEN import/export
- SQLite-backed game library
- Post-game structured review
- Move classifications
- Turning point detection
- Opening labels or opening name detection if available
- Local LLM explanations for review items
- Post-game summary
- Follow-up questions scoped to a review item
- Offline-only operation

## Optional for v1 if time allows
- More advanced library filters
- Manual annotation notes
- Review regeneration controls
- Multiple analysis presets beyond simple default tiers
- Better import deduplication UX
- Richer opening coaching presentation

## Later
- Online multiplayer
- Accounts and sync
- Voice
- Themes and advanced visual customization
- Puzzle mode
- Personality bots
- Multiple engines
- Cloud analysis
- Opening explorer database
- Training plans across many games
- Recurring weakness analytics across history

## 5. Repository Layout

A practical single-repo layout:

```text
chess-coach-app/
  package.json
  tsconfig.base.json
  electron-builder.yml            # or equivalent packaging config
  scripts/
    verify-runtime.ts
    download-stockfish.ts         # optional helper
  assets/
    icons/
    engines/
      stockfish/
        win/
        mac/
        linux/
  src/
    main/
      index.ts                    # Electron app entry
      windows.ts
      ipc/
        registerIpc.ts
        channels.ts
      services/
        appConfig.ts
        settingsStore.ts
        db.ts
        ChessService.ts
        EngineService.ts
        ReviewService.ts
        CoachService.ts
        ImportExportService.ts
        GameLibraryService.ts
        SettingsService.ts
      repositories/
        GameRepository.ts
        ReviewRepository.ts
        ImportJobRepository.ts
        SettingsRepository.ts
      engine/
        uciTypes.ts
        uciParser.ts
        stockfishProcess.ts
      coach/
        promptBuilder.ts
        modelClient.ts
        responseSchemas.ts
      review/
        classifyMove.ts
        detectTurningPoints.ts
        buildReviewArtifact.ts
      db/
        migrations/
        schema.ts
        seeds/
      utils/
        logger.ts
        errors.ts
        paths.ts
    preload/
      index.ts
      api.ts
      types.d.ts
    renderer/
      index.tsx
      App.tsx
      routes/
        Home.tsx
        Play.tsx
        Analysis.tsx
        Review.tsx
        Library.tsx
        Settings.tsx
      components/
        board/
        controls/
        review/
        library/
        coach/
        common/
      state/
        gameStore.ts
        reviewStore.ts
        settingsStore.ts
        libraryStore.ts
      hooks/
      styles/
    shared/
      types/
        game.ts
        review.ts
        engine.ts
        coach.ts
        ipc.ts
      constants/
      schemas/
        zod/
  tests/
    unit/
    integration/
    e2e/
  docs/
    spec.md
    implementation-backlog.md
```

Notes:
- Keep shared types in `src/shared`.
- Keep engine- and coach-specific parsing isolated from UI logic.
- Use repositories for DB access, services for orchestration.
- Keep renderer state lightweight; authoritative operations should live behind IPC.

## 6. Module Responsibilities and Interfaces

## 6.1 ChessService

### Responsibilities
- Own active game state operations.
- Apply and validate moves.
- Serialize/deserialize FEN and PGN.
- Expose game termination status.
- Support undo/redo where allowed by mode.

### Suggested interface

```ts
interface ChessService {
  createGame(input: CreateGameInput): ActiveGame;
  loadFromFen(fen: string): ActiveGame;
  loadFromPgn(pgn: string): ActiveGame;
  getLegalMoves(gameId: string, square?: string): LegalMove[];
  applyMove(gameId: string, move: MoveInput): ApplyMoveResult;
  undoMove(gameId: string): ActiveGame;
  exportFen(gameId: string): string;
  exportPgn(gameId: string): string;
  getStatus(gameId: string): GameStatus;
}
```

### Notes
- This service should not know about the engine or LLM.
- Keep it deterministic and test-heavy.

## 6.2 EngineService

### Responsibilities
- Manage Stockfish process lifecycle.
- Send and parse UCI commands.
- Provide best move and analysis results.
- Support analysis cancellation.

### Suggested interface

```ts
interface EngineService {
  initialize(): Promise<void>;
  isReady(): boolean;
  setOptions(options: EngineOptions): Promise<void>;
  getBestMove(input: EngineBestMoveRequest): Promise<EngineBestMoveResult>;
  analyzePosition(input: EngineAnalyzeRequest): Promise<EngineAnalysisResult>;
  analyzeGame(input: EngineAnalyzeGameRequest): Promise<GameEngineAnalysisResult>;
  stop(): Promise<void>;
  shutdown(): Promise<void>;
}
```

### Notes
- Prefer one engine manager with serialized requests for v1.
- Add queueing instead of parallel engine instances unless required.
- Surface raw PV and normalized eval.

## 6.3 ReviewService

### Responsibilities
- Convert engine outputs into user-facing review artifacts.
- Classify moves.
- Detect turning points.
- Assemble structured data for coach prompts.

### Suggested interface

```ts
interface ReviewService {
  generateReview(input: GenerateReviewInput): Promise<ReviewArtifact>;
  classifyMove(input: ClassifyMoveInput): MoveClassification;
  detectTurningPoints(input: DetectTurningPointsInput): TurningPoint[];
  getReview(reviewId: string): Promise<ReviewArtifact | null>;
}
```

### Notes
- Keep move classification rules explicit and inspectable.
- Do not bury review logic inside UI components.

## 6.4 CoachService

### Responsibilities
- Check local LLM runtime.
- Build structured prompts from review artifacts.
- Generate explanations and summaries.
- Answer bounded follow-up questions.

### Suggested interface

```ts
interface CoachService {
  checkRuntime(): Promise<CoachRuntimeStatus>;
  explainMove(input: ExplainMoveInput): Promise<MoveExplanation>;
  summarizeGame(input: SummarizeGameInput): Promise<GameSummary>;
  explainOpening(input: ExplainOpeningInput): Promise<OpeningExplanation>;
  answerFollowUp(input: CoachFollowUpInput): Promise<CoachFollowUpAnswer>;
}
```

### Notes
- All inputs should be structured and minimal.
- Avoid freeform position-only prompting.
- Store prompt version identifiers for later debugging.

## 6.5 ImportExportService

### Responsibilities
- Import PGN/FEN.
- Validate inputs.
- Normalize metadata.
- Export games and positions.

### Suggested interface

```ts
interface ImportExportService {
  importPgnFiles(paths: string[]): Promise<ImportJobResult>;
  importFen(fen: string): Promise<ImportedPositionResult>;
  exportGameToPgn(gameId: string, path: string): Promise<void>;
  exportPositionToFen(input: ExportFenInput): Promise<string>;
}
```

## 6.6 GameLibraryService

### Responsibilities
- Persist and retrieve games.
- List/filter/sort games.
- Link games to reviews and imports.

### Suggested interface

```ts
interface GameLibraryService {
  saveGame(input: SaveGameInput): Promise<SavedGameRecord>;
  updateGame(input: UpdateGameInput): Promise<SavedGameRecord>;
  listGames(query: ListGamesQuery): Promise<PaginatedGamesResult>;
  getGame(gameId: string): Promise<SavedGameRecord | null>;
  getGameWithReview(gameId: string): Promise<GameWithReview | null>;
  deleteGame(gameId: string): Promise<void>;
}
```

## 6.7 SettingsService

### Responsibilities
- Persist runtime settings.
- Expose engine, coach, analysis, and UI settings.

### Suggested interface

```ts
interface SettingsService {
  getSettings(): Promise<AppSettings>;
  updateSettings(input: Partial<AppSettings>): Promise<AppSettings>;
  resetSettings(): Promise<AppSettings>;
}
```

## 7. IPC Boundary

Use a narrow preload API. Do not expose `ipcRenderer` directly.

### Suggested preload surface

```ts
interface DesktopApi {
  game: {
    create(input: CreateGameInput): Promise<ActiveGame>;
    applyMove(input: ApplyMoveRequest): Promise<ApplyMoveResult>;
    undo(gameId: string): Promise<ActiveGame>;
    exportPgn(gameId: string): Promise<string>;
    exportFen(gameId: string): Promise<string>;
  };
  engine: {
    analyzePosition(input: EngineAnalyzeRequest): Promise<EngineAnalysisResult>;
    getBestMove(input: EngineBestMoveRequest): Promise<EngineBestMoveResult>;
    stop(): Promise<void>;
  };
  review: {
    generate(input: GenerateReviewInput): Promise<ReviewArtifact>;
    get(reviewId: string): Promise<ReviewArtifact | null>;
  };
  coach: {
    status(): Promise<CoachRuntimeStatus>;
    explainMove(input: ExplainMoveInput): Promise<MoveExplanation>;
    summarizeGame(input: SummarizeGameInput): Promise<GameSummary>;
    explainOpening(input: ExplainOpeningInput): Promise<OpeningExplanation>;
    answerFollowUp(input: CoachFollowUpInput): Promise<CoachFollowUpAnswer>;
  };
  library: {
    list(query: ListGamesQuery): Promise<PaginatedGamesResult>;
    get(gameId: string): Promise<GameWithReview | null>;
  };
  io: {
    importPgnFiles(): Promise<ImportJobResult>;
    exportGameToPgn(gameId: string): Promise<void>;
    importFen(fen: string): Promise<ImportedPositionResult>;
  };
  settings: {
    get(): Promise<AppSettings>;
    update(input: Partial<AppSettings>): Promise<AppSettings>;
  };
}
```

## 8. Core Shared Types

The coding agent may adjust fields, but these categories should exist.

## 8.1 Game types

```ts
type GameMode = 'PVP' | 'PVC' | 'CVC' | 'ANALYSIS';
type GameSource = 'LOCAL_PLAY' | 'IMPORTED_PGN' | 'IMPORTED_FEN';
type PlayerColor = 'WHITE' | 'BLACK';
type GameResult = '1-0' | '0-1' | '1/2-1/2' | '*';

type SavedGameRecord = {
  id: string;
  mode: GameMode;
  source: GameSource;
  event?: string | null;
  site?: string | null;
  whiteName?: string | null;
  blackName?: string | null;
  userColor?: PlayerColor | null;
  result: GameResult;
  startFen?: string | null;
  finalFen: string;
  pgn: string;
  openingCode?: string | null;
  openingName?: string | null;
  timeControl?: string | null;
  termination?: string | null;
  playedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  hasReview: boolean;
  importJobId?: string | null;
};
```

## 8.2 Engine types

```ts
type EngineScore = {
  type: 'cp' | 'mate';
  value: number;
  perspective: 'WHITE' | 'BLACK' | 'SIDE_TO_MOVE';
};

type PrincipalVariation = {
  movesUci: string[];
  movesSan?: string[];
};

type EngineAnalysisResult = {
  fen: string;
  depth: number;
  selDepth?: number;
  score: EngineScore;
  pv: PrincipalVariation;
  nodes?: number;
  nps?: number;
  timeMs?: number;
  bestMoveUci?: string;
};
```

## 8.3 Review types

```ts
type MoveCategory =
  | 'BOOK'
  | 'BEST'
  | 'EXCELLENT'
  | 'GOOD'
  | 'INACCURACY'
  | 'MISTAKE'
  | 'BLUNDER'
  | 'FORCED'
  | 'UNKNOWN';

type ReviewedMove = {
  ply: number;
  san: string;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  playedBy: 'WHITE' | 'BLACK';
  evalBefore: EngineScore;
  evalAfter: EngineScore;
  bestMoveUci?: string | null;
  bestMoveSan?: string | null;
  bestLine?: PrincipalVariation | null;
  category: MoveCategory;
  swing: number;
  isTurningPoint: boolean;
  openingNameAtMove?: string | null;
};

type TurningPoint = {
  ply: number;
  category: MoveCategory;
  swing: number;
  title: string;
};

type ReviewArtifact = {
  id: string;
  gameId: string;
  analysisPreset: 'FAST' | 'STANDARD' | 'DEEP';
  openingName?: string | null;
  reviewedMoves: ReviewedMove[];
  turningPoints: TurningPoint[];
  summaryFacts: {
    whiteAccuracy?: number | null;
    blackAccuracy?: number | null;
    totalBlundersWhite: number;
    totalBlundersBlack: number;
    totalMistakesWhite: number;
    totalMistakesBlack: number;
  };
  createdAt: string;
  updatedAt: string;
};
```

## 8.4 Coach types

```ts
type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

type MoveExplanation = {
  reviewId: string;
  ply: number;
  summary: string;
  whyItMatters: string;
  betterIdea: string;
  whatToLearn: string;
  confidence?: 'LOW' | 'MEDIUM' | 'HIGH';
};

type GameSummary = {
  reviewId: string;
  overallSummary: string;
  keyLessons: string[];
  openingNotes?: string[];
  recurringThemes?: string[];
};

type OpeningExplanation = {
  openingName?: string | null;
  ideas: string[];
  commonMistakes: string[];
  whatToAimFor: string[];
};
```

## 9. Database Plan

The agent may refine the schema, but the following tables should exist conceptually.

## Required tables
- `games`
- `reviews`
- `review_moves`
- `coach_messages` or `coach_outputs`
- `import_jobs`
- `imported_files`
- `settings`

## Suggested minimum fields

### `games`
- id
- mode
- source
- white_name
- black_name
- user_color
- result
- pgn
- final_fen
- opening_code
- opening_name
- time_control
- termination
- played_at
- created_at
- updated_at

### `reviews`
- id
- game_id
- preset
- opening_name
- summary_facts_json
- created_at
- updated_at

### `review_moves`
- id
- review_id
- ply
- san
- uci
- fen_before
- fen_after
- played_by
- eval_before_json
- eval_after_json
- best_move_uci
- best_move_san
- best_line_json
- category
- swing
- is_turning_point

### `coach_outputs`
- id
- review_id
- ply_nullable
- kind
- skill_level
- prompt_version
- request_json
- response_json
- created_at

### `import_jobs`
- id
- source_kind
- status
- imported_count
- skipped_count
- failed_count
- report_json
- created_at

## Notes
- Storing some structured JSON is acceptable in v1.
- Normalize only where it materially improves queryability.
- Keep the migration history explicit.

## 10. Review Pipeline Design

The review pipeline should be deterministic and engine-led.

## Suggested flow
1. Load game PGN.
2. Reconstruct move sequence.
3. Analyze pre-move or post-move positions per ply.
4. Capture eval and PV.
5. Compute evaluation swing.
6. Classify move quality.
7. Mark top turning points.
8. Detect opening name if available.
9. Persist review artifact.
10. Allow coach generation from that artifact.

## Classification guidance
The exact thresholds can be tuned later, but the coding agent should implement clear, configurable thresholds.

For example:
- classify using centipawn loss or win-probability loss
- treat forced moves carefully
- avoid over-classifying opening book moves as mistakes when still in opening theory if opening detection exists

The implementation should keep thresholds centralized in one module.

## 11. Coach Prompting Rules

The coach must be tightly constrained.

## Rules
- Never ask the model to determine the legal move list.
- Never ask the model to evaluate a position from scratch.
- Always provide engine-produced facts.
- Keep prompts structured and compact.
- Request output in strict JSON when possible.
- Include skill level in the prompt input.
- Keep follow-up questions scoped to one reviewed move or opening context.

## Move explanation input shape
The coach should receive a compact object like:

```json
{
  "skillLevel": "BEGINNER",
  "openingName": "Italian Game",
  "playedMove": "Nf3",
  "bestMove": "Bc4",
  "category": "MISTAKE",
  "evalBefore": { "type": "cp", "value": 20, "perspective": "WHITE" },
  "evalAfter": { "type": "cp", "value": -110, "perspective": "WHITE" },
  "bestLine": ["..."],
  "positionSummary": "White to move after ...Nc6",
  "instruction": "Explain why the move was worse, what idea was missed, and what the player should learn."
}
```

## 12. Testing Plan

## Unit tests
Focus on:
- chess move application and serialization helpers
- UCI parser
- move classification logic
- turning point detection
- PGN import validation
- prompt construction

## Integration tests
Focus on:
- engine startup and request flow
- review generation from a sample PGN
- DB write/read roundtrip
- import pipeline for a sample Chess.com PGN export
- coach fallback when runtime is unavailable

## End-to-end smoke tests
Focus on:
- create local game, play moves, finish, save
- import PGN, run review, open review
- ask for move explanation

## 13. Critical Risks and Controls

## Risk: engine process instability
Control:
- isolate process management
- add readiness checks
- serialize requests in v1
- add restart handling

## Risk: LLM hallucinated chess advice
Control:
- engine provides factual context
- tight prompt boundaries
- structured outputs
- no freeform “analyze this position” mode in v1 coach

## Risk: long analysis freezing UI
Control:
- run heavy analysis in main-side services
- use async job model and progress events
- allow cancellation

## Risk: import inconsistency across PGN sources
Control:
- validate and normalize headers
- preserve raw PGN
- keep import reports

## Risk: schema churn
Control:
- use explicit migrations
- store some v1 payloads as JSON instead of premature over-normalization

## 14. Suggested Initial Implementation Order by PR / Work Chunk

A coding agent can execute in this order:

1. Bootstrap Electron + preload + renderer + shared types.
2. Add ChessService and playable PvP board.
3. Add clocks, move list, board controls, PGN/FEN generation.
4. Add EngineService and basic position analysis.
5. Add PvC and CvC modes.
6. Add SQLite + migrations + save/load games.
7. Add library screen and replay flow.
8. Add import/export flows.
9. Add analysis board.
10. Add full review pipeline and persisted review artifacts.
11. Add CoachService and move explanation flow.
12. Add post-game summary and opening explanation.
13. Harden packaging, error handling, tests, and performance.

## 15. Definition of Done for v1

v1 is done when all of the following are true:
- The app runs fully offline.
- A user can play local games in PvP, PvC, and CvC modes.
- A user can import PGN and FEN.
- A user can save, reopen, and export games.
- A user can run engine-backed post-game review.
- The review clearly shows top mistakes and best alternatives.
- The user can request local LLM explanations for review items.
- The app remains usable if the LLM runtime is missing.
- Core flows work in a packaged desktop build.

## 16. Instruction to Coding Agent

When implementing, optimize for:
- correctness over polish
- explicit data contracts over implicit coupling
- testable services over UI-embedded logic
- stable offline workflows over optional convenience features

Do not expand scope into online systems, voice, personalities, multiple engines, or cloud-dependent features.

The product center is the review workflow. If a tradeoff must be made, preserve post-game review quality over peripheral feature breadth.
