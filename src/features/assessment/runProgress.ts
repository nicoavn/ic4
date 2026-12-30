import type { ProgressionState } from '@backend/assessment/engine'

export type RunProgress = {
  topicsTotal: number
  topicsCompleted: number
  answered: number
  currentQuestion: number
  percent: number
  caption: string
}

function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm
}

/**
 * Countable run progress. Adaptive selection asks a variable number of
 * questions per topic, so the bar tracks completed queue topics rather than
 * an invented question total.
 */
export function runProgress(state: ProgressionState): RunProgress {
  const topicsTotal = state.queue.length
  const topicsCompleted = state.queue.filter((id) => state.subconcepts[id]?.done).length
  const answered = state.answeredQuestionIds.length
  const currentQuestion = state.currentQuestionId ? answered + 1 : answered
  const percent =
    topicsTotal === 0 ? 0 : Math.min(100, (topicsCompleted / topicsTotal) * 100)

  const topicLabel = `${topicsCompleted} of ${topicsTotal} ${plural(topicsTotal, 'topic', 'topics')} complete`
  const questionLabel = `Question ${currentQuestion}`
  const answerLabel = `${answered} ${plural(answered, 'answer', 'answers')} recorded`
  const caption = `${topicLabel} · ${questionLabel} · ${answerLabel}`

  return {
    topicsTotal,
    topicsCompleted,
    answered,
    currentQuestion,
    percent,
    caption,
  }
}
