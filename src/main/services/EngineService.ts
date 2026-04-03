import { createRequire } from 'node:module'
import { parseBestMoveLine, parseInfoLine } from '@main/engine/uciParser'
import type {
  EngineAnalyzeRequest,
  EngineAnalysisResult,
  EngineBestMoveRequest,
  EngineBestMoveResult,
  EngineOptions
} from '@shared/types/engine'

const require = createRequire(import.meta.url)
const initStockfish = require('stockfish') as (
  engineFlavor?: string
) => Promise<{
  listener?: (line: string) => void
  sendCommand: (command: string) => void
}>

export class EngineService {
  private engine: Awaited<ReturnType<typeof initStockfish>> | null = null
  private queue = Promise.resolve()
  private ready = false
  private currentStop: (() => void) | null = null

  async initialize() {
    if (this.engine) {
      return
    }

    this.engine = await initStockfish('lite-single')
    await this.runCommandSequence(['uci'], (line) => line === 'uciok')
    await this.runCommandSequence(['isready'], (line) => line === 'readyok')
    this.ready = true
  }

  isReady() {
    return this.ready
  }

  async setOptions(options: EngineOptions) {
    await this.initialize()
    if (options.skillLevel !== undefined) {
      await this.runCommandSequence(
        [`setoption name Skill Level value ${options.skillLevel}`, 'isready'],
        (line) => line === 'readyok'
      )
    }
  }

  async getBestMove(
    input: EngineBestMoveRequest
  ): Promise<EngineBestMoveResult> {
    await this.initialize()
    return this.enqueue(async () => {
      let current: EngineAnalysisResult = {
        fen: input.fen,
        depth: 0,
        score: { type: 'cp', value: 0, perspective: 'SIDE_TO_MOVE' },
        pv: { movesUci: [] }
      }

      const bestMove = await this.runCommandSequence(
        [
          'ucinewgame',
          'isready',
          `position fen ${input.fen}`,
          input.moveTimeMs
            ? `go movetime ${input.moveTimeMs}`
            : `go depth ${input.depth ?? 12}`
        ],
        (line) => Boolean(parseBestMoveLine(line)),
        (line) => {
          const parsed = parseInfoLine(input.fen, line, current)
          if (parsed) {
            current = parsed
          }
        }
      )

      const parsedBestMove = parseBestMoveLine(bestMove)
      if (!parsedBestMove) {
        throw new Error('Engine did not return a bestmove line')
      }

      current.bestMoveUci = parsedBestMove.bestMoveUci
      return {
        bestMoveUci: parsedBestMove.bestMoveUci,
        ponderUci: parsedBestMove.ponderUci,
        analysis: current
      }
    })
  }

  async analyzePosition(
    input: EngineAnalyzeRequest
  ): Promise<EngineAnalysisResult> {
    const result = await this.getBestMove(input)
    return result.analysis
  }

  async stop() {
    this.currentStop?.()
    this.currentStop = null
  }

  async shutdown() {
    await this.stop()
    this.engine = null
    this.ready = false
  }

  private enqueue<T>(task: () => Promise<T>) {
    const next = this.queue.then(task, task)
    this.queue = next.then(
      () => undefined,
      () => undefined
    )
    return next
  }

  private async runCommandSequence(
    commands: string[],
    doneWhen: (line: string) => boolean,
    onLine?: (line: string) => void
  ): Promise<string> {
    await this.initialize()
    const engine = this.engine
    if (!engine) {
      throw new Error('Engine unavailable')
    }

    return new Promise((resolve, reject) => {
      let settled = false

      const timeout = setTimeout(() => {
        cleanup()
        reject(new Error('Engine command timed out'))
      }, 20000)

      const cleanup = () => {
        settled = true
        clearTimeout(timeout)
        engine.listener = undefined
        this.currentStop = null
      }

      this.currentStop = () => {
        if (settled) {
          return
        }

        engine.sendCommand('stop')
        cleanup()
        reject(new Error('Engine analysis stopped'))
      }

      engine.listener = (line) => {
        if (settled) {
          return
        }

        onLine?.(line)
        if (doneWhen(line)) {
          cleanup()
          resolve(line)
        }
      }

      for (const command of commands) {
        engine.sendCommand(command)
      }
    })
  }
}
