import {
  applyScoredAnswer,
  createInitialState,
  ENGINE_VERSION,
  startAttempt,
  type AnswerResponse,
  type EvaluationResult,
  type ProgressionState,
  type ResultSummary,
} from '@backend/assessment/engine'
import { assertNoEvaluationLeak } from '@backend/assessment/contracts'
import {
  completeAssessmentAttempt,
  createAssessmentAttempt,
  recordAttemptAnswer,
  saveAssessmentState,
} from '@backend/assessment/api'
import { CONCEPTS } from '@/data/concepts'
import { getPublicQuestion, toEngineBank } from '@/data/publicQuestions'
import { backend, hasBackendEnv } from '@/lib/backend'
import {
  type ActiveAttempt,
  type ScoringMode,
  pushHistory,
  saveActiveAttempt,
} from './sessionStore'
import type { AssessmentMode, TargetLevel } from './setupOptions'

function newLocalId(): string {
  return `local-${crypto.randomUUID()}`
}

function subconceptsForGroups(groupIds: string[]): string[] {
  if (!groupIds.length) {
    return CONCEPTS.filter((c) => c.kind === 'subconcept').map((c) => c.id)
  }
  const set = new Set(groupIds)
  return CONCEPTS.filter((c) => c.kind === 'subconcept' && c.parentId && set.has(c.parentId)).map(
    (c) => c.id,
  )
}

/** Non-authoritative demo score — never uses answer keys in the browser. */
export function demoScore(response: AnswerResponse): EvaluationResult {
  let score = 0.55
  if ('selectedId' in response && response.selectedId) score = 0.82
  if ('selectedIds' in response) {
    score = Math.min(1, 0.35 + response.selectedIds.length * 0.22)
  }
  if ('ranking' in response) {
    score = response.ranking.length >= 4 ? 0.78 : 0.5
  }
  return {
    questionId: 'demo',
    type: 'single',
    level: 1,
    score: Math.round(score * 1000) / 1000,
    passed: score >= 0.7,
    engineVersion: `${ENGINE_VERSION}-demo`,
  }
}

/**
 * `record_attempt_answer` returns an `attempt_answer` row. Safe scoring lives on
 * `result` (jsonb), not as top-level `score` / `passed` columns. Reading the row
 * fields directly yields undefined → Number(undefined ?? 0) === 0 for every answer.
 */
export function parseRecordedAnswerResult(
  raw: unknown,
  fallback: Pick<EvaluationResult, 'questionId' | 'type' | 'level'>,
): EvaluationResult {
  const row = (Array.isArray(raw) ? raw[0] : raw) as Record<string, unknown> | null
  const nested =
    row && typeof row.result === 'object' && row.result !== null
      ? (row.result as Record<string, unknown>)
      : null
  // Prefer nested result; also accept a bare safe payload if the RPC ever returns one.
  const safe = nested ?? row ?? {}
  const scoreRaw = safe.score
  const score =
    typeof scoreRaw === 'number'
      ? scoreRaw
      : typeof scoreRaw === 'string' && scoreRaw.trim() !== ''
        ? Number(scoreRaw)
        : Number.NaN

  return {
    questionId: fallback.questionId,
    type: fallback.type,
    level: fallback.level,
    score: Number.isFinite(score) ? Math.max(0, Math.min(1, score)) : 0,
    passed: Boolean(safe.passed),
    engineVersion: String(safe.engineVersion ?? ENGINE_VERSION),
  }
}

export async function beginAttempt(input: {
  mode: AssessmentMode
  targetLevel: TargetLevel
  groupFilter: string[]
}): Promise<ActiveAttempt> {
  const bank = toEngineBank()
  const queue =
    input.mode === 'custom' ? subconceptsForGroups(input.groupFilter) : undefined
  const localId = newLocalId()
  let state = createInitialState({
    mode: input.mode,
    targetLevel: input.targetLevel,
    bank,
    queue,
    concepts: CONCEPTS,
    itemSeed: localId,
  })
  state = startAttempt(state, bank)

  let remoteAttemptId: string | number | undefined
  let scoringMode: ScoringMode = 'local-demo'

  if (hasBackendEnv()) {
    try {
      const attempt = await createAssessmentAttempt(backend(), {
        mode: input.mode,
        targetLevel: input.targetLevel,
        config: { groupFilter: input.groupFilter },
      })
      remoteAttemptId = attempt.id
      scoringMode = 'server'
      await saveAssessmentState(backend(), attempt.id, state as unknown as Record<string, unknown>)
    } catch {
      scoringMode = 'local-demo'
    }
  }

  const active: ActiveAttempt = {
    localId,
    remoteAttemptId,
    mode: input.mode,
    targetLevel: input.targetLevel,
    groupFilter: input.groupFilter,
    state,
    summary: null,
    lastSafeScore: null,
    scoringMode,
    updatedAt: new Date().toISOString(),
  }
  saveActiveAttempt(active)
  return active
}

export async function submitCurrentAnswer(
  attempt: ActiveAttempt,
  response: AnswerResponse,
): Promise<ActiveAttempt> {
  const bank = toEngineBank()
  const qid = attempt.state.currentQuestionId
  if (!qid) throw new Error('no current question')
  const pub = getPublicQuestion(qid)
  if (!pub) throw new Error(`missing question ${qid}`)
  const question = toEngineBank([pub])[0]!

  let result: EvaluationResult

  if (attempt.scoringMode === 'server' && attempt.remoteAttemptId != null && hasBackendEnv()) {
    const raw = await recordAttemptAnswer(backend(), {
      attemptId: attempt.remoteAttemptId,
      questionId: qid,
      response: response as unknown as Record<string, unknown>,
    })
    assertNoEvaluationLeak(raw)
    result = parseRecordedAnswerResult(raw, {
      questionId: qid,
      type: question.type,
      level: question.level,
    })
  } else {
    result = { ...demoScore(response), questionId: qid, type: question.type, level: question.level }
  }

  const advanced = applyScoredAnswer({
    state: attempt.state,
    question,
    result,
    bank,
    concepts: CONCEPTS,
  })

  let next: ActiveAttempt = {
    ...attempt,
    state: advanced.state,
    summary: advanced.summary,
    lastSafeScore: { score: result.score, passed: result.passed },
    updatedAt: new Date().toISOString(),
  }

  if (next.scoringMode === 'server' && next.remoteAttemptId != null && hasBackendEnv()) {
    try {
      if (next.state.completed && next.summary) {
        assertNoEvaluationLeak(next.summary)
        await completeAssessmentAttempt(
          backend(),
          next.remoteAttemptId,
          next.state as unknown as Record<string, unknown>,
          next.summary as unknown as Record<string, unknown>,
        )
      } else {
        await saveAssessmentState(
          backend(),
          next.remoteAttemptId,
          next.state as unknown as Record<string, unknown>,
        )
      }
    } catch {
      /* keep local progress */
    }
  }

  if (next.state.completed && next.summary) {
    finishLocally(next)
  } else {
    saveActiveAttempt(next)
  }
  return next
}

export function finishLocally(attempt: ActiveAttempt): void {
  if (!attempt.summary) return
  pushHistory({
    id: attempt.localId,
    remoteAttemptId: attempt.remoteAttemptId,
    mode: attempt.mode,
    targetLevel: attempt.targetLevel,
    completedAt: new Date().toISOString(),
    overallMastery: attempt.summary.overallMastery,
    overallConfidence: attempt.summary.overallConfidence,
    summary: attempt.summary,
    scoringMode: attempt.scoringMode,
  })
  saveActiveAttempt(null)
}

export function abandonAttempt(): void {
  saveActiveAttempt(null)
}

export function resumeFromState(state: ProgressionState, meta: Omit<ActiveAttempt, 'state' | 'summary' | 'lastSafeScore' | 'updatedAt'>): ActiveAttempt {
  const active: ActiveAttempt = {
    ...meta,
    state,
    summary: null,
    lastSafeScore: null,
    updatedAt: new Date().toISOString(),
  }
  saveActiveAttempt(active)
  return active
}

export type { ResultSummary }
