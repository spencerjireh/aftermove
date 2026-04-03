import type { ReviewedMove, TurningPoint } from '@shared/types/review'

export const detectTurningPoints = (moves: ReviewedMove[]): TurningPoint[] =>
  [...moves]
    .sort((a, b) => Math.abs(b.swing) - Math.abs(a.swing))
    .slice(0, 5)
    .map((move) => ({
      ply: move.ply,
      category: move.category,
      swing: move.swing,
      title: `Ply ${move.ply}: ${move.category.toLowerCase()} shifted the evaluation by ${Math.abs(move.swing)} cp`
    }))
