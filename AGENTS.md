# AGENTS.md

## Scope

This file applies to the repository root.

Use it as the default operating guide for coding agents working in this repo.

## Stack

- Electron desktop app
- Electron Vite
- React 19 renderer
- TypeScript in strict mode
- Vitest for unit and integration tests
- Playwright for end-to-end tests
- ESLint 9 flat config
- Prettier 3
- npm with `package-lock.json`

## Project Layout

- `src/main`: Electron main-process code, services, IPC registration, engine/review logic
- `src/preload`: Electron preload bridge
- `src/renderer`: React UI
- `src/shared`: shared types and constants used across processes
- `tests/unit`: Vitest unit tests
- `tests/integration`: Vitest integration tests
- `tests/e2e`: Playwright tests
- `scripts`: utility scripts
- `out`: generated build output, do not edit
- `dist`: packaging output, do not edit
- `test-results`: generated Playwright output, do not edit

## Package Manager

Use `npm`.

This repo has `package-lock.json` and npm scripts are the source of truth.

## Core Commands

Install dependencies:

```bash
npm install
```

Start local development:

```bash
npm run dev
```

Typecheck and build:

```bash
npm run build
```

Lint the repo:

```bash
npm run lint
```

Check formatting:

```bash
npm run format:check
```

Run all Vitest tests:

```bash
npm test
```

Equivalent explicit Vitest command:

```bash
npx vitest run
```

Run all Playwright tests:

```bash
npm run test:e2e
```

Preview the packaged app:

```bash
npm run preview
```

Build unpacked distributable directory:

```bash
npm run package:dir
```

## Single-Test Commands

Run one Vitest test file:

```bash
npx vitest run tests/unit/ChessService.test.ts
```

Run one Vitest test by name:

```bash
npx vitest run tests/unit/ChessService.test.ts -t "creates a game and applies legal moves"
```

Run one integration test file:

```bash
npx vitest run tests/integration/reviewService.test.ts
```

Run one Playwright spec file:

```bash
npx playwright test tests/e2e/app.spec.ts
```

Run one Playwright test by title:

```bash
npx playwright test tests/e2e/app.spec.ts -g "play, save, review, and explain a move"
```

If Playwright browsers are missing, install Chromium first:

```bash
npx playwright install chromium
```

## Recommended Validation Flow

For most code changes:

```bash
npm run lint
npm test
npm run build
```

For UI-only changes, also run:

```bash
npx playwright test tests/e2e/app.spec.ts
```

For a narrow fix, prefer the smallest relevant test command first, then broaden.

## Build and Tooling Facts

- Build script runs `tsc --noEmit && electron-vite build`
- ESLint runs on the repository with `eslint .`
- Prettier is configured with:
  - no semicolons
  - single quotes
  - `trailingComma: "none"`
- TypeScript is strict in both node and web configs
- Vitest uses `environment: 'node'`
- Vitest test files are matched by `tests/**/*.test.ts`
- Playwright test directory is `tests/e2e`
- Playwright web server command is `node scripts/serve-renderer.mjs`

## Aliases

Prefer repo aliases in application code:

- `@main/*` -> `src/main/*`
- `@renderer/*` -> `src/renderer/*`
- `@shared/*` -> `src/shared/*`

Tests currently use both relative imports and repo paths. Do not churn imports unnecessarily.

## Code Style

### Formatting

Follow Prettier exactly:

- no semicolons
- single quotes
- no trailing commas

Do not manually fight formatter output.

### Imports

Use ESM imports.

Group imports in this order when practical:

1. Node built-ins
2. external packages
3. internal aliases
4. relative imports
5. type-only imports

Use `import type` for type-only dependencies. This pattern is used heavily across the codebase and should be preserved.

Examples from the repo:

- `import { app, BrowserWindow } from 'electron'`
- `import type { DesktopApi } from '@shared/types/ipc'`

### Types

Prefer `type` aliases over `interface`. The codebase consistently exports `type` for data contracts and props.

Prefer string literal unions over enums.

Keep shared contracts in `src/shared/types`.

Use explicit return types when they improve boundary clarity, especially for exported functions and async service methods.

Do not weaken strict typing with `any`. If a boundary is truly unknown, use `unknown` and narrow it.

Type assertions exist in a few IPC handlers using `input as never`; do not expand that pattern casually. Prefer typed boundaries when changing those areas.

### Naming

Use:

- `PascalCase` for React components, classes, and service names
- `camelCase` for variables, functions, and methods
- `UPPER_SNAKE_CASE` for constant maps and constant-like values
- descriptive suffixes like `Service`, `Store`, `Route`, `Input`, `Result`, `Props`

Examples:

- `CoachService`
- `SettingsStore`
- `AnalysisRoute`
- `GenerateReviewInput`
- `DEFAULT_SETTINGS`

Boolean names should read clearly, such as `isGameOver`, `isCheck`, `available`.

### React Conventions

Use function components with typed props via `type FooProps = { ... }`.

Renderer components are exported as `const` arrow functions:

```ts
export const AnalysisRoute = (props: AnalysisRouteProps) => { ... }
```

Keep state local unless there is a clear shared-contract need.

For async work in effects, define an inner async function and call it with `void`.

The repo already uses React 19 APIs such as `useEffectEvent`. Follow existing patterns instead of backporting older idioms.

### Services and Dependency Injection

Main-process services are class-based.

Constructor injection is used for testability and replaceable implementations, for example:

- database handle injection
- `fetch` injection
- file system function injection
- dialog service injection

Preserve this pattern when adding service dependencies.

### Error Handling

Throw `Error` for hard failures and invalid states.

Typical patterns in this repo:

- guard clauses first
- throw a plain `Error('message')` for missing required state
- at UI and IO boundaries, catch unknown failures and convert to safe user-facing messages
- use `instanceof Error ? error.message : 'Fallback message'`

Examples:

- renderer catches and stores a user-facing string in state
- services fall back gracefully when external runtime calls fail
- settings loading falls back to defaults and logs the reason

Do not silently swallow errors unless the function is intentionally best-effort and has a clear fallback.

### Logging

Use the shared logger in main-process code when logging is needed:

- `logger.debug`
- `logger.info`
- `logger.warn`
- `logger.error`

Do not introduce ad hoc logging systems.

### Data and Validation

The repo currently uses lightweight manual guards and typed contracts more than schema-based validation.

Do not introduce new validation libraries or broad validation abstractions unless there is a concrete trust-boundary need.

### Comments

Keep comments sparse.

Add comments only when the code would otherwise be hard to parse quickly. Prefer self-explanatory names and simple control flow.

## Testing Conventions

Vitest:

- use `describe`, `it`, and `expect`
- keep tests focused on behavior
- use simple inline fixtures when possible
- avoid over-mocking unless isolation requires it

Playwright:

- e2e tests stub the desktop bridge through `window.__CHAISS_TEST_API__`
- follow the existing smoke-flow style unless deeper coverage is required

When adding tests, place them in the existing directory that matches scope:

- unit logic -> `tests/unit`
- service/integration behavior -> `tests/integration`
- renderer smoke/user flows -> `tests/e2e`

## Repository-Specific Guidance

- Do not edit generated output under `out`, `dist`, or `test-results`
- Respect Electron process boundaries:
  - `src/main` for privileged operations
  - `src/preload` for safe bridging
  - `src/renderer` for UI
  - `src/shared` for shared contracts
- Keep cross-process payload shapes in shared types
- Prefer small, direct changes over introducing new abstractions
- Preserve existing file naming and structure unless there is a strong reason to reorganize

## Agent Notes

Before making changes:

1. Read the relevant script/config/test file instead of assuming defaults
2. Prefer the smallest correct change
3. Run the narrowest relevant test first
4. Run broader validation before finishing when feasible

If you change build, IPC contracts, shared types, or app startup behavior, run at least:

```bash
npm run lint
npm test
npm run build
```

## Editor Rule Files

No repository-local Cursor or Copilot instruction files were found at the time this guide was written:

- no `.cursorrules`
- no `.cursor/rules/`
- no `.github/copilot-instructions.md`

If any of those files are added later, treat them as additional repo-specific instructions alongside this file.
