import { Chess } from 'chess.js'
import { ECO } from 'chess-openings'

export type OpeningMatch = {
  code: string
  name: string
}

const eco = new ECO()

export const detectOpening = (fen: string): OpeningMatch | null => {
  const entry = eco.lookupSync(fen)
  return entry ? { code: entry.code, name: entry.name } : null
}

export const detectOpeningFromPgn = (
  pgn: string,
  startFen?: string | null
): OpeningMatch | null => {
  if (!pgn.trim()) {
    return startFen ? detectOpening(startFen) : null
  }

  const chess = new Chess(startFen ?? undefined)
  chess.loadPgn(pgn)

  const replay = new Chess(startFen ?? undefined)
  let latestMatch: OpeningMatch | null = detectOpening(replay.fen())

  for (const move of chess.history({ verbose: true })) {
    replay.move(move)
    latestMatch = detectOpening(replay.fen()) ?? latestMatch
  }

  return latestMatch
}
