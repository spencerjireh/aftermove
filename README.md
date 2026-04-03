[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](./LICENSE)
![Status: Honest Beta](https://img.shields.io/badge/status-honest_beta-2563EB)
![Offline: Local First](https://img.shields.io/badge/offline-local_first-111827)
![Electron](https://img.shields.io/badge/electron-37-47848F?logo=electron&logoColor=white)
![React](https://img.shields.io/badge/react-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/typescript-strict-3178C6?logo=typescript&logoColor=white)
![Stockfish](https://img.shields.io/badge/engine-Stockfish-7C3AED)
![Coach: Local AI](https://img.shields.io/badge/coach-local_AI-6B7280)

# Aftermove

Aftermove is an offline desktop chess coach for local play, Stockfish analysis, structured post-game review, and local AI move explanations.

Everything runs on your machine. Games, reviews, and coaching context stay local.

## What It Does

- Play local chess games with legal move enforcement, clocks, undo, resign, draw handling, and board flip controls
- Analyze positions and engine play with Stockfish
- Save games and reviews locally with SQLite
- Import PGN, validate FEN, and export games back to PGN
- Generate structured post-game reviews with move classifications and turning points
- Explain moves, summarize games, and answer follow-up questions through a local Ollama-compatible coach runtime
- Keep the review workflow usable when the coach runtime is unavailable

## Status

Aftermove is beyond prototype stage, but it is not a polished v1 yet.

Core offline flows for play, analysis, persistence, review, and local coaching already work. The main remaining gaps are around hardening, deeper end-to-end coverage, opening detection, richer library and import UX, and stronger review and analysis controls.

## Stack

- Electron desktop app
- React 19 renderer
- TypeScript in strict mode
- Stockfish for chess engine analysis
- SQLite via `better-sqlite3` for local persistence
- Ollama-compatible local HTTP runtime for coaching features
- Vitest and Playwright for validation

## Requirements

- Node.js with npm
- A local Ollama-compatible runtime if you want coach features
- Playwright Chromium if you want to run browser or Electron end-to-end tests
- Local toolchain support for native `better-sqlite3` rebuilds. The provided npm scripts handle the rebuild steps.

The default coach settings expect `http://127.0.0.1:11434` and model `llama3.2:3b`.

## Platform Notes

- The repo currently assumes a source-first local setup.
- Packaging config exists for macOS and Windows directory builds.
- Public release binaries are not published yet.
- Linux packaging is not configured yet.

## Getting Started

```bash
npm install
npm run dev
```

The development and test scripts rebuild native dependencies for the correct runtime when needed.

## Development Commands

```bash
npm run dev
npm run build
npm run lint
npm run format:check
npm test
npm run test:e2e
npm run test:e2e:electron
npm run package:dir
```

## Project Structure

- `src/main` contains Electron main-process code, services, IPC registration, engine integration, and review logic
- `src/preload` exposes the safe desktop bridge to the renderer
- `src/renderer` contains the React UI
- `src/shared` contains shared types and constants used across process boundaries
- `tests/unit`, `tests/integration`, and `tests/e2e` cover unit, integration, and end-to-end flows
- `docs` contains maintainership and roadmap documents

## Current Limitations

- Opening detection is still incomplete
- Library filtering, sorting, and import UX are still baseline-only
- Review and analysis flows need stronger progress, cancellation, and recovery behavior
- Coach runtime checks and response validation need hardening
- Release automation and packaged-build validation are still catching up

## Roadmap

1. Add stronger end-to-end coverage across Electron, IPC, SQLite, and engine flows
2. Implement reliable opening detection or opening labeling
3. Harden review and analysis UX with better progress, cancellation, and recovery handling
4. Expand library and import UX to match the backend capabilities already present

## Contributing

Contributions are welcome. For code changes, run `npm run lint`, `npm test`, and `npm run build` before opening a pull request.

## Additional Documentation

- `docs/current-state.md` tracks the current implementation status and v1 blockers
- `docs/implementation-backlog.md` preserves the original roadmap and planning context

## License

MIT. See `LICENSE`.
