import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import { getDesktopApi } from '@renderer/api'
import { AnalysisRoute } from '@renderer/routes/Analysis'
import { LibraryRoute } from '@renderer/routes/Library'
import { PlayRoute } from '@renderer/routes/Play'
import { ReviewRoute } from '@renderer/routes/Review'
import { SettingsRoute } from '@renderer/routes/Settings'
import { buildAnalysisPositions } from '@renderer/utils/game'
import type { PingResponse } from '@shared/types/ipc'
import type {
  ActiveGame,
  GameMode,
  ListGamesQuery,
  PlayerColor,
  SavedGameRecord
} from '@shared/types/game'
import type { AppSettings, AppTheme } from '@shared/types/settings'
import type { EngineAnalysisResult } from '@shared/types/engine'
import type { GameWithReview, ImportJobResult } from '@shared/types/library'
import type { ReviewArtifact } from '@shared/types/review'
import type {
  CoachRuntimeStatus,
  GameSummary,
  MoveExplanation,
  OpeningExplanation,
  SkillLevel
} from '@shared/types/coach'

type View = 'play' | 'library' | 'analysis' | 'review' | 'settings'

const themeOptions: AppTheme[] = ['system', 'light', 'dark']
const tabs: View[] = ['play', 'library', 'analysis', 'review', 'settings']
const modeOptions: GameMode[] = ['PVP', 'PVC', 'CVC']
const skillLevels: SkillLevel[] = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED']
const defaultLibraryQuery: ListGamesQuery = {
  mode: 'ALL',
  result: 'ALL',
  source: 'ALL',
  reviewed: 'ALL'
}

const getReviewPreset = (reviewDepth: number): 'FAST' | 'STANDARD' | 'DEEP' => {
  if (reviewDepth <= 8) {
    return 'FAST'
  }

  if (reviewDepth >= 14) {
    return 'DEEP'
  }

  return 'STANDARD'
}

const getBusyLabel = (busy: string) => {
  switch (busy) {
    case 'new-game':
      return 'Creating game'
    case 'engine':
      return 'Waiting for engine move'
    case 'analysis':
      return 'Analyzing position'
    case 'review':
      return 'Generating review'
    case 'coach':
      return 'Generating move explanation'
    case 'coach-summary':
      return 'Generating summary and opening notes'
    default:
      return busy
  }
}

const getErrorMessage = (cause: unknown, fallback: string) =>
  cause instanceof Error ? cause.message : fallback

const desktopApi = getDesktopApi()

export const App = () => {
  const [activeView, setActiveView] = useState<View>('play')
  const [ping, setPing] = useState<PingResponse | null>(null)
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [coachStatus, setCoachStatus] = useState<CoachRuntimeStatus | null>(
    null
  )
  const [library, setLibrary] = useState<SavedGameRecord[]>([])
  const [currentGame, setCurrentGame] = useState<ActiveGame | null>(null)
  const [currentMode, setCurrentMode] = useState<GameMode>('PVP')
  const [userColor, setUserColor] = useState<PlayerColor>('WHITE')
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null)
  const [dragSquare, setDragSquare] = useState<string | null>(null)
  const [promotionMove, setPromotionMove] = useState<{
    from: string
    to: string
  } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [libraryQuery, setLibraryQuery] = useState<ListGamesQuery>(
    defaultLibraryQuery
  )
  const [importReport, setImportReport] = useState<ImportJobResult | null>(null)
  const [fenInput, setFenInput] = useState('')
  const [analysisGame, setAnalysisGame] = useState<
    GameWithReview['game'] | null
  >(null)
  const [analysisPly, setAnalysisPly] = useState(0)
  const [analysis, setAnalysis] = useState<EngineAnalysisResult | null>(null)
  const [reviewGameId, setReviewGameId] = useState<string>('')
  const [review, setReview] = useState<ReviewArtifact | null>(null)
  const [selectedReviewPly, setSelectedReviewPly] = useState<number | null>(
    null
  )
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('BEGINNER')
  const [moveExplanation, setMoveExplanation] =
    useState<MoveExplanation | null>(null)
  const [gameSummary, setGameSummary] = useState<GameSummary | null>(null)
  const [openingExplanation, setOpeningExplanation] =
    useState<OpeningExplanation | null>(null)
  const [followUpQuestion, setFollowUpQuestion] = useState('')
  const [followUpAnswer, setFollowUpAnswer] = useState('')
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const [pingResponse, loadedSettings, loadedCoachStatus, games] =
          await Promise.all([
            desktopApi.ping(),
            desktopApi.settings.get(),
            desktopApi.coach.status(),
            desktopApi.library.list(defaultLibraryQuery)
          ])

        setPing(pingResponse)
        setSettings(loadedSettings)
        setCoachStatus(loadedCoachStatus)
        setLibrary(games.items)

        if (games.items[0]) {
          setReviewGameId(games.items[0].id)
          setAnalysisGame(games.items[0])
        }
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Bootstrap failed')
      }
    }

    void bootstrap()
  }, [])

  useEffect(() => {
    const interval = window.setInterval(
      () => setTick((value) => value + 1),
      250
    )
    return () => window.clearInterval(interval)
  }, [])

  const analysisPositions = useMemo(
    () =>
      analysisGame
        ? buildAnalysisPositions(analysisGame.pgn, analysisGame.startFen)
        : [],
    [analysisGame]
  )

  const resetReviewOutputs = () => {
    setMoveExplanation(null)
    setGameSummary(null)
    setOpeningExplanation(null)
    setFollowUpQuestion('')
    setFollowUpAnswer('')
  }

  const runAction = async <T,>(
    fallback: string,
    task: () => Promise<T>
  ): Promise<T | null> => {
    setError(null)

    try {
      return await task()
    } catch (cause) {
      setError(getErrorMessage(cause, fallback))
      return null
    }
  }

  const refreshLibrary = useEffectEvent(async () => {
    try {
      const games = await desktopApi.library.list(libraryQuery)
      setLibrary(games.items)
      if (!reviewGameId && games.items[0]) {
        setReviewGameId(games.items[0].id)
      }
    } catch (cause) {
      setError(getErrorMessage(cause, 'Failed to refresh library'))
    }
  })

  useEffect(() => {
    void refreshLibrary()
  }, [libraryQuery, refreshLibrary])

  useEffect(() => {
    if (!currentGame || !settings) {
      return
    }

    const isEngineTurn =
      (currentGame.mode === 'PVC' &&
        currentGame.sideToMove !== (currentGame.userColor ?? 'WHITE')) ||
      currentGame.mode === 'CVC'

    if (!isEngineTurn || currentGame.status.isGameOver || busy === 'engine') {
      return
    }

    const runEngineTurn = async () => {
      try {
        setBusy('engine')
        const engineMove = await desktopApi.engine.getBestMove({
          fen: currentGame.fen,
          depth: settings.engineDepth,
          moveTimeMs: settings.engineMoveTimeMs
        })

        const move = engineMove.bestMoveUci
        const result = await desktopApi.game.applyMove({
          gameId: currentGame.id,
          move: {
            from: move.slice(0, 2),
            to: move.slice(2, 4),
            promotion: move[4] as 'q' | 'r' | 'b' | 'n' | undefined
          }
        })
        setCurrentGame(result.game)
        await refreshLibrary()
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Engine move failed')
      } finally {
        setBusy(null)
      }
    }

    void runEngineTurn()
  }, [busy, currentGame, refreshLibrary, settings])

  const startGame = async () => {
    try {
      setBusy('new-game')
      setError(null)
      const game = await desktopApi.game.create({
        mode: currentMode,
        userColor: currentMode === 'PVP' ? null : userColor,
        initialClockMs: 5 * 60 * 1000,
        incrementMs: 2000
      })
      setCurrentGame(game)
      setSelectedSquare(null)
      setActiveView('play')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Failed to create game')
    } finally {
      setBusy(null)
    }
  }

  const submitMove = async (
    from: string,
    to: string,
    promotion?: 'q' | 'r' | 'b' | 'n'
  ) => {
    if (!currentGame) {
      return
    }

    try {
      const result = await desktopApi.game.applyMove({
        gameId: currentGame.id,
        move: { from, to, promotion }
      })
      setCurrentGame(result.game)
      setSelectedSquare(null)
      await refreshLibrary()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Move failed')
    }
  }

  const handleSquareClick = async (square: string) => {
    if (!currentGame || currentGame.status.isGameOver) {
      return
    }

    if (
      selectedSquare &&
      currentGame.legalMovesBySquare[selectedSquare]?.includes(square)
    ) {
      const selectedPiece = currentGame.board.find(
        (entry) => entry.square === selectedSquare
      )?.piece
      if (
        selectedPiece?.type === 'p' &&
        (square.endsWith('1') || square.endsWith('8'))
      ) {
        setPromotionMove({ from: selectedSquare, to: square })
      } else {
        await submitMove(selectedSquare, square)
      }
      return
    }

    if (currentGame.legalMovesBySquare[square]) {
      setSelectedSquare(square)
    } else {
      setSelectedSquare(null)
    }
  }

  const manualSaveGame = async () => {
    if (!currentGame) {
      return
    }

    await runAction('Failed to save game', async () => {
      const saved = await desktopApi.game.save(currentGame.id)
      setReviewGameId(saved.id)
      await refreshLibrary()
    })
  }

  const openLibraryGame = async (gameId: string) => {
    setError(null)

    try {
      const loaded = await desktopApi.library.get(gameId)
      if (!loaded) {
        setError('Saved game not found')
        return false
      }

      setAnalysisGame(loaded.game)
      setAnalysisPly(0)
      setAnalysis(null)
      setReviewGameId(gameId)
      setReview(loaded.review)
      setSelectedReviewPly(loaded.review?.reviewedMoves[0]?.ply ?? null)
      resetReviewOutputs()
      return true
    } catch (cause) {
      setError(getErrorMessage(cause, 'Failed to load saved game'))
      return false
    }
  }

  const analyzeCurrentPosition = async () => {
    const currentAnalysisPosition = analysisPositions[analysisPly] ?? null
    if (!currentAnalysisPosition || !settings) {
      return
    }

    setBusy('analysis')
    try {
      const result = await desktopApi.engine.analyzePosition({
        fen: currentAnalysisPosition.fen,
        depth: settings.engineDepth,
        moveTimeMs: settings.engineMoveTimeMs
      })
      setAnalysis(result)
    } catch (cause) {
      setError(
        cause instanceof Error && cause.message === 'Engine analysis stopped'
          ? 'Analysis cancelled'
          : cause instanceof Error
            ? cause.message
            : 'Analysis failed'
      )
    } finally {
      setBusy(null)
    }
  }

  const cancelEngineWork = async () => {
    try {
      await desktopApi.engine.stop()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Cancel failed')
    }
  }

  const generateReview = async () => {
    if (!reviewGameId) {
      return
    }

    setBusy('review')
    try {
      if (!settings) {
        throw new Error('Settings unavailable')
      }

      const generated = await desktopApi.review.generate({
        gameId: reviewGameId,
        preset: getReviewPreset(settings.reviewDepth),
        depth: settings.reviewDepth
      })
      setReview(generated)
      setSelectedReviewPly(generated.reviewedMoves[0]?.ply ?? null)
      resetReviewOutputs()
      await refreshLibrary()
    } catch (cause) {
      setError(
        cause instanceof Error && cause.message === 'Engine analysis stopped'
          ? 'Review generation cancelled'
          : cause instanceof Error
            ? cause.message
            : 'Review generation failed'
      )
    } finally {
      setBusy(null)
    }
  }

  const explainMove = async () => {
    if (!review || !selectedReviewPly) {
      return
    }

    setBusy('coach')
    try {
      const explanation = await runAction('Failed to explain move', () =>
        desktopApi.coach.explainMove({
          reviewId: review.id,
          ply: selectedReviewPly,
          skillLevel
        })
      )

      if (explanation) {
        setMoveExplanation(explanation)
      }
    } finally {
      setBusy(null)
    }
  }

  const summarizeReview = async () => {
    if (!review) {
      return
    }

    setBusy('coach-summary')
    try {
      const summary = await runAction('Failed to summarize game', () =>
        desktopApi.coach.summarizeGame({
          reviewId: review.id,
          skillLevel
        })
      )
      if (!summary) {
        return
      }

      const opening = await runAction('Failed to explain opening', () =>
        desktopApi.coach.explainOpening({
          reviewId: review.id,
          skillLevel
        })
      )

      if (!opening) {
        return
      }

      setGameSummary(summary)
      setOpeningExplanation(opening)
    } finally {
      setBusy(null)
    }
  }

  const askFollowUp = async () => {
    if (!review || !selectedReviewPly || !followUpQuestion.trim()) {
      return
    }

    const answer = await runAction('Failed to answer follow-up question', () =>
      desktopApi.coach.answerFollowUp({
        reviewId: review.id,
        ply: selectedReviewPly,
        skillLevel,
        question: followUpQuestion.trim()
      })
    )

    if (answer) {
      setFollowUpAnswer(answer.answer)
    }
  }

  const importPgnFiles = async () => {
    await runAction('Failed to import PGN files', async () => {
      const result = await desktopApi.io.importPgnFiles()
      setImportReport(result)
      await refreshLibrary()
    })
  }

  const importFen = async () => {
    await runAction('Failed to import FEN', async () => {
      const result = await desktopApi.io.importFen(fenInput)
      const game = await desktopApi.game.load({
        fen: result.fen,
        mode: 'ANALYSIS',
        source: 'IMPORTED_FEN'
      })
      setCurrentGame(game)
      setActiveView('play')
    })
  }

  const saveSettings = async () => {
    if (!settings) {
      return
    }

    await runAction('Failed to save settings', async () => {
      const next = await desktopApi.settings.update(settings)
      setSettings(next)
      setCoachStatus(await desktopApi.coach.status())
    })
  }

  const flipBoard = async () => {
    if (!currentGame) {
      return
    }

    const game = await runAction('Failed to flip board', () =>
      desktopApi.game.flip(currentGame.id)
    )

    if (game) {
      setCurrentGame(game)
    }
  }

  const undoCurrentMove = async () => {
    if (!currentGame) {
      return
    }

    const game = await runAction('Failed to undo move', () =>
      desktopApi.game.undo(currentGame.id)
    )

    if (game) {
      setCurrentGame(game)
    }
  }

  const resignGame = async () => {
    if (!currentGame) {
      return
    }

    const game = await runAction('Failed to resign game', () =>
      desktopApi.game.resign(currentGame.id)
    )

    if (game) {
      setCurrentGame(game)
      await refreshLibrary()
    }
  }

  const offerDraw = async () => {
    if (!currentGame) {
      return
    }

    const game = await runAction('Failed to offer draw', () =>
      desktopApi.game.offerDraw(currentGame.id)
    )

    if (game) {
      setCurrentGame(game)
      await refreshLibrary()
    }
  }

  const exportGame = async () => {
    if (!currentGame) {
      return
    }

    await runAction('Failed to export PGN', () =>
      desktopApi.io.exportGameToPgn(currentGame.id)
    )
  }

  const exportFenToBox = async () => {
    if (!currentGame) {
      return
    }

    const fen = await runAction('Failed to export FEN', () =>
      desktopApi.io.exportPositionToFen(currentGame.id)
    )

    if (fen) {
      setFenInput(fen)
    }
  }

  const openAnalysisGame = async (gameId: string) => {
    if (await openLibraryGame(gameId)) {
      setActiveView('analysis')
    }
  }

  const openReviewGame = async (gameId: string) => {
    if (await openLibraryGame(gameId)) {
      setActiveView('review')
    }
  }

  const exportLibraryGame = async (gameId: string) => {
    await runAction('Failed to export PGN', () =>
      desktopApi.io.exportGameToPgn(gameId)
    )
  }

  return (
    <main className="shell">
      <section className="topbar panel">
        <div>
          <p className="eyebrow">Offline Desktop Chess Coach</p>
          <h1>Play, analyze, review, and coach locally.</h1>
        </div>
        <div className="topbar-meta">
          <span className="status-pill">IPC {ping?.message ?? '...'}</span>
          <span
            className={
              coachStatus?.available
                ? 'status-pill success'
                : 'status-pill warn'
            }
          >
            Coach {coachStatus?.available ? 'online' : 'offline'}
          </span>
        </div>
      </section>

      <nav className="tabbar">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            className={activeView === tab ? 'chip chip-active' : 'chip'}
            onClick={() => setActiveView(tab)}
          >
            {tab}
          </button>
        ))}
      </nav>

      {activeView === 'play' ? (
        <PlayRoute
          currentGame={currentGame}
          currentMode={currentMode}
          userColor={userColor}
          modeOptions={modeOptions}
          selectedSquare={selectedSquare}
          dragSquare={dragSquare}
          fenInput={fenInput}
          onSetCurrentMode={setCurrentMode}
          onSetUserColor={setUserColor}
          onSetFenInput={setFenInput}
          onSetDragSquare={setDragSquare}
          onSetSelectedSquare={setSelectedSquare}
          onStartGame={startGame}
          onHandleSquareClick={handleSquareClick}
          onFlip={flipBoard}
          onUndo={undoCurrentMove}
          onResign={resignGame}
          onOfferDraw={offerDraw}
          onManualSaveGame={manualSaveGame}
          onExportGame={exportGame}
          onExportFenToBox={exportFenToBox}
          onImportFen={importFen}
        />
      ) : null}

      {activeView === 'library' ? (
        <LibraryRoute
          library={library}
          query={libraryQuery}
          importReport={importReport}
          onSetQuery={setLibraryQuery}
          onImportPgnFiles={importPgnFiles}
          onRefreshLibrary={refreshLibrary}
          onOpenAnalysis={openAnalysisGame}
          onOpenReview={openReviewGame}
          onExport={exportLibraryGame}
        />
      ) : null}

      {activeView === 'analysis' ? (
        <AnalysisRoute
          library={library}
          analysisGame={analysisGame}
          analysisPositions={analysisPositions}
          analysisPly={analysisPly}
          analysis={analysis}
          isAnalyzing={busy === 'analysis'}
          onOpenLibraryGame={async (gameId) => {
            await openLibraryGame(gameId)
          }}
          onSetAnalysisPly={setAnalysisPly}
          onAnalyzeCurrentPosition={analyzeCurrentPosition}
          onCancelAnalysis={cancelEngineWork}
        />
      ) : null}

      {activeView === 'review' ? (
        <ReviewRoute
          library={library}
          reviewGameId={reviewGameId}
          review={review}
          selectedReviewPly={selectedReviewPly}
          skillLevels={skillLevels}
          skillLevel={skillLevel}
          isReviewing={busy === 'review'}
          moveExplanation={moveExplanation}
          gameSummary={gameSummary}
          openingExplanation={openingExplanation}
          followUpQuestion={followUpQuestion}
          followUpAnswer={followUpAnswer}
          onSetReviewGameId={setReviewGameId}
          onSetSelectedReviewPly={setSelectedReviewPly}
          onSetSkillLevel={setSkillLevel}
          onSetFollowUpQuestion={setFollowUpQuestion}
          onGenerateReview={generateReview}
          onCancelReview={cancelEngineWork}
          onExplainMove={explainMove}
          onSummarizeReview={summarizeReview}
          onAskFollowUp={askFollowUp}
        />
      ) : null}

      {activeView === 'settings' ? (
        <SettingsRoute
          settings={settings}
          coachStatus={coachStatus}
          themeOptions={themeOptions}
          onSetSettings={setSettings}
          onSaveSettings={saveSettings}
        />
      ) : null}

      {promotionMove ? (
        <section className="promotion-modal panel">
          <h2>Choose promotion</h2>
          <div className="field-row">
            {(['q', 'r', 'b', 'n'] as const).map((promotion) => (
              <button
                key={promotion}
                type="button"
                className="chip chip-active"
                onClick={() => {
                  void submitMove(
                    promotionMove.from,
                    promotionMove.to,
                    promotion
                  )
                  setPromotionMove(null)
                }}
              >
                {promotion.toUpperCase()}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {busy ? <div className="busy-banner">Working: {getBusyLabel(busy)}</div> : null}
      {error ? <section className="panel error">{error}</section> : null}
      <div className="tick-hidden">{tick}</div>
    </main>
  )
}
