# Aftermove - Current State

## Purpose

This document is the maintainer-facing source of truth for the current implementation status.

- `docs/implementation-backlog.md` remains the original roadmap and planning artifact.
- This file describes what is currently implemented, what is partial, and what still blocks a credible v1.

## Current Status Summary

The project is beyond prototype stage and already supports the core offline desktop flow:

- Electron app shell with preload-isolated IPC
- local chess play with legal move enforcement
- Stockfish-backed analysis and engine play
- SQLite-backed saved games and persisted reviews
- PGN import/export and FEN validation
- local coach integration with offline fallback behavior

The main gap is not the absence of core features. The main gap is that several later-phase areas are implemented only to a baseline level and are not yet hardened enough to count as fully complete.

## Phase Status

| Phase                                       | Status          | Notes                                                                                                                       |
| ------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 0. Repo bootstrap and runtime skeleton      | Complete        | Electron shell, preload bridge, IPC baseline, logger, and settings persistence exist.                                       |
| 1. Chess core and playable board            | Complete        | Local PvP play works with legal moves, promotion, move history, clocks, and game-end handling.                              |
| 2. Engine integration and PvC / CvC         | Mostly complete | Stockfish integration, position analysis, PvC, and CvC exist, but engine hardening and coverage are still light.            |
| 3. Persistence and game library             | Partial         | SQLite persistence works, but library UX is still baseline-only and does not expose the available filter surface well.      |
| 4. Import/export and external PGN ingestion | Partial         | PGN import/export and FEN validation exist, but import job persistence and richer duplicate/export flows are missing.       |
| 5. Analysis board and engine analysis UI    | Partial         | Analysis route, eval, PV, and move stepping exist, but controls for cancel/progress/depth tuning are limited.               |
| 6. Post-game review pipeline                | Partial         | Structured review generation and persistence exist, but opening detection and richer review facts are still missing.        |
| 7. Local LLM coach integration              | Partial         | Coach runtime integration works with offline fallback, but response validation and runtime/model checks are minimal.        |
| 8. Hardening and v1 polish                  | Partial         | There is baseline testing and packaging config, but real end-to-end validation and long-run UX hardening remain incomplete. |

## Phase Details

### Phase 0 - Complete

Implemented:

- Electron main process bootstraps a single window
- preload bridge exposes a narrow API instead of direct Node access
- IPC registration is modularized
- process-level error logging exists
- settings persistence exists

Why this is complete:

- The app boots in development and the renderer communicates through preload-mediated IPC.

### Phase 1 - Complete

Implemented:

- playable board UI
- legal move enforcement
- promotion handling
- move list and PGN/FEN export support
- board flip, undo, resign, draw baseline
- local clocks

Remaining caveat:

- Test coverage is lighter than ideal for a completed core phase, but the implemented user-facing functionality matches the original phase intent.

### Phase 2 - Mostly Complete

Implemented:

- Stockfish-backed `EngineService`
- UCI startup and readiness flow
- best-move and analysis requests
- renderer flows for PvC and CvC

Still weak:

- no strong end-to-end engine integration coverage
- no clear strength-preset UX surfaced to the user
- no explicit recovery/deadlock coverage for long-running CvC or repeated reset flows

### Phase 3 - Partial

Implemented:

- SQLite database and schema migration bootstrap
- game persistence and review linkage
- library route and saved-game listing
- reopen game into analysis/review flows

Missing or weak:

- library UI only exposes search, not the broader mode/result/source/reviewed filtering supported by the backend
- no explicit sort controls
- no persistence-across-restart coverage proving the saved-game flow end-to-end
- replay flow is functional but still thin relative to the original phase goal

### Phase 4 - Partial

Implemented:

- PGN import
- single-game PGN export
- FEN validation/import path
- invalid PGN failure handling

Missing or weak:

- `import_jobs` schema exists but import job history is not actually persisted or surfaced
- duplicate handling is simple PGN string matching
- no selected-games export flow
- FEN support is valid but narrow in UX scope

### Phase 5 - Partial

Implemented:

- dedicated analysis route
- live evaluation requests
- principal variation display
- step-through game review on the board

Missing or weak:

- no user-facing cancel flow wired to engine stop behavior
- no strong analysis depth/time controls in the analysis route
- no annotation shell beyond the minimum review display
- ad hoc FEN loading is not a fully developed analysis-first workflow

### Phase 6 - Partial

Implemented:

- move-by-move review generation
- move classification
- turning-point detection
- persisted review artifacts
- reopen review without rerunning analysis

Missing or weak:

- opening detection is effectively absent beyond reusing imported opening metadata
- `bestMoveSan` is not populated
- review summary facts are still sparse
- renderer review generation does not appear to honor configurable review depth as a first-class setting-driven pipeline

### Phase 7 - Partial

Implemented:

- Ollama-style local runtime integration
- move explanation, game summary, opening explanation, and follow-up flows
- offline fallback behavior when the runtime is unavailable
- coach output persistence

Missing or weak:

- runtime check verifies reachability more than true model availability
- LLM responses are not schema-validated before use
- no cancellation support for in-flight coach requests
- follow-up flow rebuilds move explanation context each time instead of using a tighter scoped state model

### Phase 8 - Partial

Implemented:

- packaging baseline exists
- unit, integration, and renderer smoke tests exist
- long-running work is kept on the main side rather than the renderer

Missing or weak:

- current Playwright coverage mocks the desktop API instead of exercising real Electron, IPC, SQLite, Stockfish, and coach runtime behavior
- no database backup/export strategy
- limited progress UX for imports and review generation
- no evidence of packaged-build validation for core flows

## v1 Blockers

These are the highest-priority gaps between the current codebase and a credible v1 definition of done.

1. Opening detection or reliable opening labeling is still missing.
2. Real end-to-end validation does not cover the actual desktop stack.
3. Review and analysis flows need stronger progress, cancel, and long-run resilience UX.
4. Library and import workflows are still baseline-only and under-surface available capabilities.
5. Settings and defaults need consistency cleanup so the configured behavior is reliable and maintainable.

## Non-Blocking Gaps

These should not be described as finished, but they are secondary to the blockers above.

- richer library filtering and sorting UX
- selected-games export UX
- stronger engine integration test coverage
- stronger coach response validation and observability
- better packaged-flow verification
- richer review facts and annotations

## Recommended Next Work Order

1. Fix settings/default consistency and make the settings-driven analysis and review behavior explicit.
2. Add real end-to-end coverage for the Electron/IPC/database/engine stack.
3. Implement opening detection or opening labeling that does not depend only on imported PGN metadata.
4. Harden review and analysis UX with progress, cancellation, and recovery handling.
5. Expand library and import UX to match the backend capabilities already present.

## Documentation Guidance

- Keep `docs/implementation-backlog.md` as the original roadmap and planning context.
- Treat this file as the current maintainer-facing source of truth.
- When implementation status changes materially, update this file first rather than editing historical phase labels in the old backlog.
