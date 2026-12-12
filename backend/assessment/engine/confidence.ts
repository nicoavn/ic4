import type { SubconceptProgress } from './types'

/**
 * Confidence is separate from mastery score.
 * - More consistent level scores → higher confidence
 * - Confirmation agreement (both attempts similar) → boost
 * - Sparse evidence → lower confidence
 */
export function computeConfidence(progress: SubconceptProgress): number {
  const all = [
    ...progress.levelScores[1],
    ...progress.levelScores[2],
    ...progress.levelScores[3],
  ]
  if (all.length === 0) return 0

  const mean = all.reduce((a, b) => a + b, 0) / all.length
  const variance =
    all.reduce((acc, s) => acc + (s - mean) * (s - mean), 0) / all.length
  const consistency = Math.max(0, 1 - Math.sqrt(variance) * 1.5)

  const evidenceFactor = Math.min(1, all.length / 3)

  let confirmationBoost = 0
  if (progress.pendingConfirmation === null && all.length >= 2) {
    // Look for paired scores at same level with small delta.
    for (const level of [1, 2, 3] as const) {
      const scores = progress.levelScores[level]
      if (scores.length >= 2) {
        const delta = Math.abs(scores[0]! - scores[1]!)
        confirmationBoost = Math.max(confirmationBoost, delta <= 0.25 ? 0.15 : 0)
      }
    }
  }

  const raw = consistency * 0.7 + evidenceFactor * 0.3 + confirmationBoost
  return Math.round(Math.max(0, Math.min(1, raw)) * 1000) / 1000
}
