import type { Level, SubconceptProgress } from './types'

/**
 * Mastery uses ceilings 20 / 35 / 45 based on highest level with evidence,
 * then normalizes earned score mass over that capacity.
 *
 * L1 contributes up to 20, L2 adds 15 (to 35), L3 adds 10 (to 45).
 * Within a level, evidence is the mean of recorded scores for that level.
 */
export function capacityForCeiling(ceiling: 0 | Level): number {
  if (ceiling <= 0) return 0
  if (ceiling === 1) return 20
  if (ceiling === 2) return 35
  return 45
}

function mean(scores: number[]): number {
  if (scores.length === 0) return 0
  return scores.reduce((a, b) => a + b, 0) / scores.length
}

export function computeMastery(progress: Pick<SubconceptProgress, 'levelScores' | 'ceiling'>): number {
  const ceiling = progress.ceiling
  if (ceiling <= 0) return 0

  const l1 = mean(progress.levelScores[1])
  const l2 = mean(progress.levelScores[2])
  const l3 = mean(progress.levelScores[3])

  let earned = 0
  if (ceiling >= 1) earned += l1 * 20
  if (ceiling >= 2) earned += l2 * 15
  if (ceiling >= 3) earned += l3 * 10

  const capacity = capacityForCeiling(ceiling)
  return capacity === 0 ? 0 : Math.round((earned / capacity) * capacity * 100) / 100
}

export function normalizeMasteryDisplay(mastery: number, ceiling: 0 | Level): number {
  const capacity = capacityForCeiling(ceiling)
  if (capacity === 0) return 0
  return Math.round((mastery / capacity) * 1000) / 1000
}

/**
 * Knowledge ceiling: highest level where the learner has at least one passing
 * score (or confirmed pass). Failing a level does not raise the ceiling.
 */
export function deriveCeiling(levelScores: SubconceptProgress['levelScores']): 0 | Level {
  const pass = (scores: number[]) => scores.some((s) => s >= 0.7)
  if (pass(levelScores[3]) && levelScores[2].length > 0) return 3
  if (pass(levelScores[2]) && levelScores[1].length > 0) return 2
  if (pass(levelScores[1])) return 1
  if (levelScores[1].length > 0 || levelScores[2].length > 0 || levelScores[3].length > 0) {
    // Attempted but no pass yet — ceiling stays at 0 until first pass.
    return 0
  }
  return 0
}

export function raiseCeiling(current: 0 | Level, reached: Level, passed: boolean): 0 | Level {
  if (!passed) return current
  return (Math.max(current, reached) as 0 | Level)
}
