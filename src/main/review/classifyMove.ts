import type { MoveCategory } from '@shared/types/review'

export const classifyMove = (swing: number): MoveCategory => {
  const loss = Math.abs(swing)

  if (loss <= 15) {
    return 'BEST'
  }

  if (loss <= 40) {
    return 'EXCELLENT'
  }

  if (loss <= 90) {
    return 'GOOD'
  }

  if (loss <= 180) {
    return 'INACCURACY'
  }

  if (loss <= 320) {
    return 'MISTAKE'
  }

  return 'BLUNDER'
}
