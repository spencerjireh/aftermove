import type { EngineAnalysisResult, EngineScore } from '@shared/types/engine'

const parseNumber = (value: string | undefined) =>
  value === undefined ? undefined : Number.parseInt(value, 10)

const defaultScore: EngineScore = {
  type: 'cp',
  value: 0,
  perspective: 'SIDE_TO_MOVE'
}

export const parseInfoLine = (
  fen: string,
  line: string,
  previous?: EngineAnalysisResult
): EngineAnalysisResult | null => {
  if (!line.startsWith('info ')) {
    return null
  }

  const depthMatch = line.match(/\bdepth\s+(\d+)/)
  const pvMatch = line.match(/\bpv\s+(.+)$/)
  const cpMatch = line.match(/\bscore\s+cp\s+(-?\d+)/)
  const mateMatch = line.match(/\bscore\s+mate\s+(-?\d+)/)

  return {
    fen,
    depth: parseNumber(depthMatch?.[1]) ?? previous?.depth ?? 0,
    selDepth: parseNumber(line.match(/\bseldepth\s+(\d+)/)?.[1]),
    score: cpMatch
      ? {
          type: 'cp',
          value: Number.parseInt(cpMatch[1], 10),
          perspective: 'SIDE_TO_MOVE'
        }
      : mateMatch
        ? {
            type: 'mate',
            value: Number.parseInt(mateMatch[1], 10),
            perspective: 'SIDE_TO_MOVE'
          }
        : (previous?.score ?? defaultScore),
    pv: {
      movesUci:
        pvMatch?.[1]?.trim().split(/\s+/).filter(Boolean) ??
        previous?.pv.movesUci ??
        []
    },
    nodes: parseNumber(line.match(/\bnodes\s+(\d+)/)?.[1]) ?? previous?.nodes,
    nps: parseNumber(line.match(/\bnps\s+(\d+)/)?.[1]) ?? previous?.nps,
    timeMs: parseNumber(line.match(/\btime\s+(\d+)/)?.[1]) ?? previous?.timeMs,
    bestMoveUci: previous?.bestMoveUci
  }
}

export const parseBestMoveLine = (line: string) => {
  const match = line.match(/^bestmove\s+(\S+)(?:\s+ponder\s+(\S+))?$/)

  if (!match) {
    return null
  }

  return {
    bestMoveUci: match[1],
    ponderUci: match[2] ?? null
  }
}
