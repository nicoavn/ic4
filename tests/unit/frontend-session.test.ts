import { describe, expect, it } from 'vitest'
import {
  applyScoredAnswer,
  createInitialState,
  startAttempt,
} from '@backend/assessment/engine'
import { CONCEPTS } from '@/data/concepts'
import { PUBLIC_QUESTIONS, toEngineBank } from '@/data/publicQuestions'
import { demoScore } from '@/features/assessment/orchestrate'

describe('frontend session helpers', () => {
  it('loads public bank without evaluation keys', () => {
    expect(PUBLIC_QUESTIONS.length).toBe(210)
    const sample = JSON.stringify(PUBLIC_QUESTIONS[0])
    expect(sample).not.toMatch(/correctOptionIds|rankingIdeal|explanation/)
  })

  it('advances a quick attempt with demo scores', () => {
    const bank = toEngineBank()
    let state = createInitialState({ mode: 'quick', targetLevel: 'senior', bank })
    state = startAttempt(state, bank)
    expect(state.currentQuestionId).toBeTruthy()

    const q = bank.find((x) => x.id === state.currentQuestionId)!
    const result = {
      ...demoScore({ selectedId: q.optionIds[0]! }),
      questionId: q.id,
      type: q.type,
      level: q.level,
    }
    const next = applyScoredAnswer({
      state,
      question: q,
      result,
      bank,
      concepts: CONCEPTS,
    })
    expect(next.state.answeredQuestionIds).toContain(q.id)
    expect(next.state.answeredQuestionIds.length).toBe(1)
  })
})
