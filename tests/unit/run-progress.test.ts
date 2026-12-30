import { describe, expect, it } from 'vitest'
import {
  applyScoredAnswer,
  createInitialState,
  startAttempt,
} from '@backend/assessment/engine'
import { CONCEPTS } from '@/data/concepts'
import { toEngineBank } from '@/data/publicQuestions'
import { demoScore } from '@/features/assessment/orchestrate'
import { runProgress } from '@/features/assessment/runProgress'

function startCustom(queue: string[]) {
  const bank = toEngineBank()
  let state = createInitialState({
    mode: 'custom',
    targetLevel: 'senior',
    bank,
    queue,
  })
  return startAttempt(state, bank)
}

function answerCurrent(state: ReturnType<typeof startCustom>) {
  const bank = toEngineBank()
  const q = bank.find((x) => x.id === state.currentQuestionId)
  if (!q) throw new Error('no current question')
  const result = {
    ...demoScore({ selectedId: q.optionIds[0]! }),
    questionId: q.id,
    type: q.type,
    level: q.level,
  }
  return applyScoredAnswer({
    state,
    question: q,
    result,
    bank,
    concepts: CONCEPTS,
  }).state
}

describe('run progress', () => {
  it('starts at zero completed topics with question 1 and no invented total', () => {
    const queue = ['caching.placement', 'caching.invalidation', 'caching.stampede']
    const progress = runProgress(startCustom(queue))

    expect(progress.topicsTotal).toBe(3)
    expect(progress.topicsCompleted).toBe(0)
    expect(progress.answered).toBe(0)
    expect(progress.currentQuestion).toBe(1)
    expect(progress.percent).toBe(0)
    expect(progress.caption).toBe('0 of 3 topics complete · Question 1 · 0 answers recorded')
    expect(progress.caption).not.toMatch(/of \d+ questions/i)
  })

  it('keeps the bar on completed topics while answers and questions increase', () => {
    const queue = ['caching.placement', 'caching.invalidation']
    let state = startCustom(queue)
    state = answerCurrent(state)
    const progress = runProgress(state)

    expect(progress.answered).toBe(1)
    expect(progress.currentQuestion).toBe(2)
    expect(progress.topicsCompleted).toBe(0)
    expect(progress.percent).toBe(0)
    expect(progress.caption).toBe('0 of 2 topics complete · Question 2 · 1 answer recorded')
    // Old bar used answered / (queue.length * 2.5), which would already show fill.
    expect(progress.percent).not.toBeCloseTo((1 / (queue.length * 2.5)) * 100)
  })

  it('advances the bar when a topic completes, independent of question count', () => {
    const queue = ['caching.placement', 'caching.invalidation']
    let state = startCustom(queue)
    let guard = 0
    while (!state.subconcepts['caching.placement']?.done && state.currentQuestionId && guard < 8) {
      state = answerCurrent(state)
      guard += 1
    }

    const progress = runProgress(state)
    expect(state.subconcepts['caching.placement']?.done).toBe(true)
    expect(progress.topicsCompleted).toBe(1)
    expect(progress.percent).toBe(50)
    expect(progress.answered).toBeGreaterThan(1)
    expect(progress.answered).toBeLessThanOrEqual(6)
    expect(progress.caption).toContain('1 of 2 topics complete')
    expect(progress.caption).toContain(`${progress.answered} answers recorded`)
  })
})
