export const DEFAULT_SETTINGS = {
  theme: 'system',
  autoSaveGames: true,
  logLevel: 'info',
  engineDepth: 12,
  engineMoveTimeMs: 400,
  reviewDepth: 10,
  coachEndpoint: 'http://127.0.0.1:11434',
  coachModel: 'llama3.2:3b'
} as const
