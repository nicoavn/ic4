import { computeConfidence } from './confidence'
import { evaluateAnswer, toSafeResult } from './evaluation'
import { computeMastery, raiseCeiling } from './mastery'
import { buildResultSummary } from './recommendations'
import {
  emptySubconceptProgress,
  listSubconceptIds,
  modeQueueLimit,
  selectNextQuestion,
} from './selection'
import {
  ENGINE_VERSION,
  MAX_QUESTIONS_PER_SUBCONCEPT,
  type AnswerResponse,
  type ConceptMeta,
  type EngineQuestion,
  type EvaluationResult,
  type ProgressionState,
  type QuestionEvaluation,
  type ResultSummary,
} from './types'

export function createInitialState(input: {
  mode: ProgressionState['mode']
  targetLevel: ProgressionState['targetLevel']
  bank: EngineQuestion[]
  queue?: string[]
  concepts?: ConceptMeta[]
  itemSeed?: string
}): ProgressionState {
  const all = listSubconceptIds(input.bank)
  const queue = input.queue?.length
    ? input.queue
    : modeQueueLimit(input.mode, all, input.concepts)

  return {
    version: 2,
    engineVersion: ENGINE_VERSION,
    mode: input.mode,
    targetLevel: input.targetLevel,
    answeredQuestionIds: [],
    subconcepts: Object.fromEntries(queue.map((id) => [id, emptySubconceptProgress()])),
    activeSubconceptId: queue[0] ?? null,
    currentQuestionId: null,
    queue,
    completed: false,
    itemSeed: input.itemSeed,
  }
}

export function startAttempt(
  state: ProgressionState,
  bank: EngineQuestion[],
): ProgressionState {
  const next = selectNextQuestion(state, bank)
  return {
    ...state,
    activeSubconceptId: next.activeSubconceptId,
    currentQuestionId: next.question?.id ?? null,
    completed: next.completed,
  }
}

function hasConfirmationAlternative(
  state: ProgressionState,
  question: EngineQuestion,
  bank: EngineQuestion[],
): boolean {
  const answered = new Set(state.answeredQuestionIds)
  answered.add(question.id)
  return bank.some(
    (q) =>
      q.subconceptId === question.subconceptId &&
      q.level === question.level &&
      !answered.has(q.id),
  )
}

function applyEvaluationToSubconcept(
  state: ProgressionState,
  question: EngineQuestion,
  result: EvaluationResult,
  bank: EngineQuestion[],
): ProgressionState {
  const subId = question.subconceptId
  const prev = state.subconcepts[subId] ?? emptySubconceptProgress()
  const levelScores = {
    1: [...prev.levelScores[1]],
    2: [...prev.levelScores[2]],
    3: [...prev.levelScores[3]],
  }
  levelScores[question.level] = [...levelScores[question.level], result.score]

  let pendingConfirmation = prev.pendingConfirmation
  let ceiling = prev.ceiling

  if (pendingConfirmation && pendingConfirmation.level === question.level) {
    // Confirmation answer received.
    const confirmed =
      result.passed && pendingConfirmation.firstScore >= 0.7
        ? true
        : result.score >= 0.7 && pendingConfirmation.firstScore >= 0.55
    ceiling = raiseCeiling(ceiling, question.level, confirmed || result.passed)
    pendingConfirmation = null
  } else if (!prev.pendingConfirmation && result.passed && question.level > ceiling) {
    // First pass at this level — queue confirmation when an unused alternative exists.
    if (hasConfirmationAlternative(state, question, bank)) {
      pendingConfirmation = {
        level: question.level,
        firstScore: result.score,
        firstQuestionId: question.id,
      }
    } else {
      ceiling = raiseCeiling(ceiling, question.level, true)
    }
  } else if (result.passed) {
    ceiling = raiseCeiling(ceiling, question.level, true)
  }

  const asked = prev.asked + 1
  const draft = {
    ...prev,
    asked,
    ceiling,
    levelScores,
    pendingConfirmation,
    done: false,
    mastery: 0,
    confidence: 0,
  }
  draft.mastery = computeMastery(draft)
  draft.confidence = computeConfidence(draft)
  draft.done =
    asked >= MAX_QUESTIONS_PER_SUBCONCEPT ||
    (ceiling >= 3 && pendingConfirmation === null) ||
    (ceiling >= 2 &&
      pendingConfirmation === null &&
      asked >= 4 &&
      state.mode === 'quick')

  const answeredQuestionIds = state.answeredQuestionIds.includes(question.id)
    ? state.answeredQuestionIds
    : [...state.answeredQuestionIds, question.id]

  return {
    ...state,
    answeredQuestionIds,
    subconcepts: {
      ...state.subconcepts,
      [subId]: draft,
    },
  }
}

export type SubmitAnswerOutput = {
  state: ProgressionState
  evaluation: EvaluationResult
  safeResult: Record<string, unknown>
  nextQuestionId: string | null
  summary: ResultSummary | null
}

/** Apply a scored result (from server or local evaluate) and advance selection. */
export function applyScoredAnswer(input: {
  state: ProgressionState
  question: EngineQuestion
  result: EvaluationResult
  bank: EngineQuestion[]
  concepts: ConceptMeta[]
}): {
  state: ProgressionState
  nextQuestionId: string | null
  summary: ResultSummary | null
} {
  if (input.state.completed) {
    throw new Error('attempt already completed')
  }
  if (input.state.answeredQuestionIds.includes(input.question.id)) {
    throw new Error('question already answered')
  }

  let state = applyEvaluationToSubconcept(
    input.state,
    input.question,
    input.result,
    input.bank,
  )

  for (const [subId, progress] of Object.entries(state.subconcepts)) {
    if (progress.done) continue
    if (
      progress.asked >= MAX_QUESTIONS_PER_SUBCONCEPT ||
      (progress.ceiling >= 3 && progress.pendingConfirmation === null)
    ) {
      state = {
        ...state,
        subconcepts: {
          ...state.subconcepts,
          [subId]: { ...progress, done: true },
        },
      }
    }
  }

  const next = selectNextQuestion(state, input.bank)
  state = {
    ...state,
    activeSubconceptId: next.activeSubconceptId,
    currentQuestionId: next.question?.id ?? null,
    completed: next.completed,
  }

  const summary = state.completed ? buildResultSummary(state, input.concepts) : null
  return {
    state,
    nextQuestionId: next.question?.id ?? null,
    summary,
  }
}

/**
 * Pure engine step: evaluate → update progression → select next / complete.
 * Callers persist via RPCs; SQL mirrors evaluation for authoritative scoring.
 */
export function submitAnswer(input: {
  state: ProgressionState
  question: EngineQuestion
  evaluation: QuestionEvaluation
  response: AnswerResponse
  bank: EngineQuestion[]
  concepts: ConceptMeta[]
}): SubmitAnswerOutput {
  const evaluation = evaluateAnswer(input.question, input.evaluation, input.response)
  const advanced = applyScoredAnswer({
    state: input.state,
    question: input.question,
    result: evaluation,
    bank: input.bank,
    concepts: input.concepts,
  })

  return {
    state: advanced.state,
    evaluation,
    safeResult: toSafeResult(evaluation),
    nextQuestionId: advanced.nextQuestionId,
    summary: advanced.summary,
  }
}

export function parseAnswerResponse(raw: Record<string, unknown>): AnswerResponse {
  if (typeof raw.selectedId === 'string') return { selectedId: raw.selectedId }
  if (Array.isArray(raw.selectedIds)) {
    return { selectedIds: raw.selectedIds.filter((x): x is string => typeof x === 'string') }
  }
  if (Array.isArray(raw.ranking)) {
    return { ranking: raw.ranking.filter((x): x is string => typeof x === 'string') }
  }
  throw new Error('invalid answer response shape')
}
