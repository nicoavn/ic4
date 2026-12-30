import {
  MAX_QUESTIONS_PER_SUBCONCEPT,
  type ConceptMeta,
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

function hashSeed(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function orderUnused(candidates: EngineQuestion[], state: ProgressionState, subconceptId: string, level: Level): EngineQuestion[] {
  let ordered = [...candidates]
  if (state.itemSeed) {
    ordered.sort((a, b) => {
      const ha = hashSeed(`${state.itemSeed}::${subconceptId}::${level}::${a.id}`)
      const hb = hashSeed(`${state.itemSeed}::${subconceptId}::${level}::${b.id}`)
      return ha - hb || a.id.localeCompare(b.id)
    })
  }
  if (state.targetLevel === 'staff') {
    const deeper = ordered.filter((q) => q.id.endsWith('-c'))
    if (deeper.length) {
      const rest = ordered.filter((q) => !q.id.endsWith('-c'))
      ordered = [...deeper, ...rest]
    }
  }
  return ordered
}

/**
 * Pick next question for a subconcept:
 * - Start / continue at L1 → confirm → L2 → confirm → L3
 * - Alternatives for confirmation use a different unused question at same level
 * - No repeats; stop at max 6 / subconcept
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
    const alts = orderUnused(
      unusedAtLevel(bank, subconceptId, level, answered).filter(
        (q) => q.id !== progress.pendingConfirmation!.firstQuestionId,
      ),
      state,
      subconceptId,
      level,
    )
    return alts[0] ?? null
  }

  const nextLevel: Level =
    progress.ceiling === 0 ? 1 : progress.ceiling === 1 ? 2 : progress.ceiling === 2 ? 3 : 3

  // If ceiling already 3 and no pending confirmation, subconcept is complete for progression.
  if (progress.ceiling >= 3) return null

  // Need evidence at nextLevel (or L1 if ceiling 0).
  const targetLevel: Level = progress.ceiling === 0 ? 1 : nextLevel
  const candidates = orderUnused(
    unusedAtLevel(bank, subconceptId, targetLevel, answered),
    state,
    subconceptId,
    targetLevel,
  )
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

/** Six foundational subconcepts, one per group, ordered by group studyPriority. */
export function diagnosticQuickQueue(concepts: ConceptMeta[], limit = 6): string[] {
  const groups = concepts
    .filter((c) => c.kind === 'group')
    .sort((a, b) => a.studyPriority - b.studyPriority || a.id.localeCompare(b.id))
  const picked: string[] = []
  for (const group of groups) {
    const subs = concepts
      .filter((c) => c.kind === 'subconcept' && c.parentId === group.id)
      .sort((a, b) => a.studyPriority - b.studyPriority || a.id.localeCompare(b.id))
    if (subs[0]) picked.push(subs[0].id)
    if (picked.length >= limit) break
  }
  return picked
}

export function modeQueueLimit(
  mode: ProgressionState['mode'],
  allSubconcepts: string[],
  concepts?: ConceptMeta[],
): string[] {
  if (mode === 'quick') {
    if (concepts?.length) return diagnosticQuickQueue(concepts)
    return allSubconcepts.slice(0, Math.min(6, allSubconcepts.length))
  }
  if (mode === 'comprehensive') return allSubconcepts
  return allSubconcepts
}
