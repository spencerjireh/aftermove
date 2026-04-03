export type EngineScore = {
  type: 'cp' | 'mate'
  value: number
  perspective: 'WHITE' | 'BLACK' | 'SIDE_TO_MOVE'
}

export type PrincipalVariation = {
  movesUci: string[]
  movesSan?: string[]
}

export type EngineAnalysisResult = {
  fen: string
  depth: number
  selDepth?: number
  score: EngineScore
  pv: PrincipalVariation
  nodes?: number
  nps?: number
  timeMs?: number
  bestMoveUci?: string
}

export type EngineOptions = {
  skillLevel?: number
  moveTimeMs?: number
  depth?: number
}

export type EngineBestMoveRequest = {
  fen: string
  depth?: number
  moveTimeMs?: number
}

export type EngineBestMoveResult = {
  bestMoveUci: string
  ponderUci?: string | null
  analysis: EngineAnalysisResult
}

export type EngineAnalyzeRequest = {
  fen: string
  depth?: number
  moveTimeMs?: number
}

export type EngineAnalyzeGameRequest = {
  pgn: string
  depth?: number
  moveTimeMs?: number
}

export type GameEngineAnalysisResult = {
  positions: EngineAnalysisResult[]
}
