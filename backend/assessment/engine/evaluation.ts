import {
  ENGINE_VERSION,
  PASS_THRESHOLD,
  type AnswerResponse,
  type EngineQuestion,
  type EvaluationResult,
  type QuestionEvaluation,
} from './types'

function clamp01(n: number): number {
  if (Number.isNaN(n)) return 0
  return Math.max(0, Math.min(1, n))
}

function asSelectedId(response: AnswerResponse): string | null {
  if ('selectedId' in response && typeof response.selectedId === 'string') return response.selectedId
  return null
}

function asSelectedIds(response: AnswerResponse): string[] {
  if ('selectedIds' in response && Array.isArray(response.selectedIds)) {
    return [...new Set(response.selectedIds.filter((x) => typeof x === 'string'))]
  }
  const single = asSelectedId(response)
  return single ? [single] : []
}

function asRanking(response: AnswerResponse): string[] {
  if ('ranking' in response && Array.isArray(response.ranking)) {
    return response.ranking.filter((x) => typeof x === 'string')
  }
  return []
}

/** Exact match for single-select and incorrect-assumption. */
export function evaluateSingle(
  response: AnswerResponse,
  evaluation: QuestionEvaluation,
): number {
  const selected = asSelectedId(response)
  if (!selected || evaluation.correctOptionIds.length === 0) return 0
  return evaluation.correctOptionIds.includes(selected) ? 1 : 0
}

/**
 * Multi-select formula:
 * score = (#correct selected / #correct) * (1 - #incorrect selected / max(#options, 1))
 * Clamped to [0, 1].
 */
export function evaluateMultiSelect(
  response: AnswerResponse,
  evaluation: QuestionEvaluation,
  optionIds: string[],
): number {
  const selected = new Set(asSelectedIds(response))
  const correct = new Set(evaluation.correctOptionIds)
  if (correct.size === 0) return 0

  let correctSelected = 0
  let incorrectSelected = 0
  for (const id of selected) {
    if (correct.has(id)) correctSelected += 1
    else incorrectSelected += 1
  }

  const recall = correctSelected / correct.size
  const penalty = incorrectSelected / Math.max(optionIds.length, 1)
  return clamp01(recall * (1 - penalty))
}

/**
 * Weighted trade-off / consequence (UI is single-select):
 * score = sum(weight[selected]) / max(positive weights), clamped.
 * Dividing by max positive weight lets the intended best option score 1.0.
 * Missing weights count as 0.
 */
export function evaluateWeighted(
  response: AnswerResponse,
  evaluation: QuestionEvaluation,
): number {
  const selected = asSelectedIds(response)
  if (selected.length === 0) return 0

  const weights = evaluation.weights
  const positives = Object.values(weights).filter((w) => w > 0)
  const maxPositive = positives.length ? Math.max(...positives) : 0
  const denom =
    maxPositive > 0
      ? maxPositive
      : Object.values(weights).reduce((a, b) => a + Math.abs(b), 0) || 1

  let earned = 0
  for (const id of selected) {
    earned += weights[id] ?? 0
  }
  return clamp01(earned / denom)
}

/**
 * Ranking distance (Spearman footrule normalized):
 * score = 1 - (sum |pos_user - pos_ideal| / maxDistance)
 */
export function evaluateRanking(
  response: AnswerResponse,
  evaluation: QuestionEvaluation,
): number {
  const ideal = evaluation.rankingIdeal
  if (!ideal || ideal.length === 0) return 0
  const ranking = asRanking(response)
  if (ranking.length !== ideal.length) return 0
  if (new Set(ranking).size !== ranking.length) return 0
  for (const id of ideal) {
    if (!ranking.includes(id)) return 0
  }

  const idealPos = new Map(ideal.map((id, i) => [id, i]))
  let distance = 0
  ranking.forEach((id, i) => {
    distance += Math.abs(i - (idealPos.get(id) ?? i))
  })

  const n = ideal.length
  const maxDistance = n % 2 === 0 ? (n * n) / 2 : (n * n - 1) / 2
  if (maxDistance === 0) return 1
  return clamp01(1 - distance / maxDistance)
}

export function evaluateAnswer(
  question: EngineQuestion,
  evaluation: QuestionEvaluation,
  response: AnswerResponse,
): EvaluationResult {
  let score = 0
  switch (question.type) {
    case 'single':
    case 'incorrect_assumption':
      score = evaluateSingle(response, evaluation)
      break
    case 'multi_select':
      score = evaluateMultiSelect(response, evaluation, question.optionIds)
      break
    case 'trade_off':
    case 'consequence':
      score = evaluateWeighted(response, evaluation)
      break
    case 'ranking':
      score = evaluateRanking(response, evaluation)
      break
    default: {
      const _exhaustive: never = question.type
      void _exhaustive
      score = 0
    }
  }

  const passOverride = evaluation.scoringRules.passThreshold
  const threshold =
    typeof passOverride === 'number' && passOverride >= 0 && passOverride <= 1
      ? passOverride
      : PASS_THRESHOLD

  return {
    questionId: question.id,
    type: question.type,
    level: question.level,
    score: clamp01(score),
    passed: clamp01(score) >= threshold,
    engineVersion: ENGINE_VERSION,
  }
}

/** Safe client-facing subset — no keys/explanations. */
export function toSafeResult(result: EvaluationResult): Record<string, unknown> {
  return {
    status: 'scored',
    questionId: result.questionId,
    type: result.type,
    level: result.level,
    score: result.score,
    passed: result.passed,
    engineVersion: result.engineVersion,
  }
}
