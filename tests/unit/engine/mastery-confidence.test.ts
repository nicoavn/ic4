import { describe, expect, it } from 'vitest'
import {
  capacityForCeiling,
  computeConfidence,
  computeMastery,
  emptySubconceptProgress,
  raiseCeiling,
} from '@backend/assessment/engine'

describe('mastery', () => {
  it('uses 20/35/45 capacities', () => {
    expect(capacityForCeiling(0)).toBe(0)
    expect(capacityForCeiling(1)).toBe(20)
    expect(capacityForCeiling(2)).toBe(35)
    expect(capacityForCeiling(3)).toBe(45)
  })

  it('normalizes earned mass over ceiling capacity', () => {
    const progress = emptySubconceptProgress()
    progress.ceiling = 1
    progress.levelScores[1] = [1]
    expect(computeMastery(progress)).toBe(20)

    progress.ceiling = 2
    progress.levelScores[2] = [1]
    expect(computeMastery(progress)).toBe(35)

    progress.ceiling = 3
    progress.levelScores[3] = [0.5]
    // 20 + 15 + 5 = 40
    expect(computeMastery(progress)).toBe(40)
  })

  it('raises ceiling only on pass', () => {
    expect(raiseCeiling(0, 1, false)).toBe(0)
    expect(raiseCeiling(0, 1, true)).toBe(1)
    expect(raiseCeiling(1, 2, true)).toBe(2)
  })
})

describe('confidence', () => {
  it('is low with sparse inconsistent evidence', () => {
    const progress = emptySubconceptProgress()
    progress.asked = 2
    progress.levelScores[1] = [1, 0]
    const c = computeConfidence(progress)
    expect(c).toBeGreaterThan(0)
    expect(c).toBeLessThan(0.85)
  })

  it('is higher with consistent confirmation-like scores', () => {
    const progress = emptySubconceptProgress()
    progress.asked = 3
    progress.levelScores[1] = [0.9, 0.95]
    progress.levelScores[2] = [0.85]
    progress.pendingConfirmation = null
    expect(computeConfidence(progress)).toBeGreaterThan(0.7)
  })
})
