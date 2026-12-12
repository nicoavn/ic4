import {
  MAX_QUESTIONS_PER_SUBCONCEPT,
  type EngineQuestion,
  type Level,
  type ProgressionState,
  type SubconceptProgress,
} from './types'

export function emptySubconceptProgress(): SubconceptProgress {
  return {
    asked: 0,
    ceiling: 0,
    levelScores: { 1: [], 2: [], 3: [] },
    pendingConfirmation: null,
    mastery: 0,
    confidence: 0,
    done: false,
  }
}

function unusedAtLevel(
  questions: EngineQuestion[],
  subconceptId: string,
  level: Level,
  answered: Set<string>,
): EngineQuestion[] {
  return questions.filter(
    (q) =>
      q.subconceptId === subconceptId &&
      q.level === level &&
      !answered.has(q.id),
  )
}

/**
 * Pick next question for a subconcept:
 * - Start / continue at L1 → confirm → L2 → confirm → L3
 * - Alternatives for confirmation use a different unused question at same level
 * - No repeats; stop at max 5 / subconcept
 */
export function selectNextForSubconcept(
  state: ProgressionState,
  subconceptId: string,
  bank: EngineQuestion[],
): EngineQuestion | null {
  const progress = state.subconcepts[subconceptId] ?? emptySubconceptProgress()
  if (progress.done || progress.asked >= MAX_QUESTIONS_PER_SUBCONCEPT) return null

  const answered = new Set(state.answeredQuestionIds)

  if (progress.pendingConfirmation) {
    const level = progress.pendingConfirmation.level
    const alts = unusedAtLevel(bank, subconceptId, level, answered).filter(
      (q) => q.id !== progress.pendingConfirmation!.firstQuestionId,
    )
    return alts[0] ?? null
  }

  const nextLevel: Level =
    progress.ceiling === 0 ? 1 : progress.ceiling === 1 ? 2 : progress.ceiling === 2 ? 3 : 3

  // If ceiling already 3 and no pending confirmation, subconcept is complete for progression.
  if (progress.ceiling >= 3) return null

  // Need evidence at nextLevel (or L1 if ceiling 0).
  const targetLevel: Level = progress.ceiling === 0 ? 1 : nextLevel
  const candidates = unusedAtLevel(bank, subconceptId, targetLevel, answered)
  return candidates[0] ?? null
}

export function listSubconceptIds(bank: EngineQuestion[], queue?: string[]): string[] {
  if (queue && queue.length > 0) return [...queue]
  const ids = [...new Set(bank.map((q) => q.subconceptId))]
  return ids.sort()
}

/**
 * Choose the next active subconcept and question for the attempt.
 */
export function selectNextQuestion(
  state: ProgressionState,
  bank: EngineQuestion[],
): { question: EngineQuestion | null; activeSubconceptId: string | null; completed: boolean } {
  const order = listSubconceptIds(bank, state.queue.length ? state.queue : undefined)

  // Prefer finishing the active subconcept first.
  const ordered = state.activeSubconceptId
    ? [state.activeSubconceptId, ...order.filter((id) => id !== state.activeSubconceptId)]
    : order

  for (const subId of ordered) {
    const progress = state.subconcepts[subId] ?? emptySubconceptProgress()
    if (progress.done) continue
    const question = selectNextForSubconcept(state, subId, bank)
    if (question) {
      return { question, activeSubconceptId: subId, completed: false }
    }
    // No question available → mark done locally (caller persists).
  }

  return { question: null, activeSubconceptId: null, completed: true }
}

export function modeQueueLimit(mode: ProgressionState['mode'], allSubconcepts: string[]): string[] {
  if (mode === 'quick') return allSubconcepts.slice(0, Math.min(6, allSubconcepts.length))
  if (mode === 'comprehensive') return allSubconcepts
  return allSubconcepts
}
