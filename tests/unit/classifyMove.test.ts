import { describe, expect, it } from 'vitest'
import { classifyMove } from '../../src/main/review/classifyMove'

describe('classifyMove', () => {
  it('classifies best and excellent moves', () => {
    expect(classifyMove(8)).toBe('BEST')
    expect(classifyMove(32)).toBe('EXCELLENT')
  })

  it('classifies inaccuracies, mistakes, and blunders', () => {
    expect(classifyMove(110)).toBe('INACCURACY')
    expect(classifyMove(250)).toBe('MISTAKE')
    expect(classifyMove(500)).toBe('BLUNDER')
  })
})
