import { describe, expect, it } from 'vitest'
import {
  applyScoredAnswer,
  createInitialState,
  startAttempt,
} from '@backend/assessment/engine'
import { CONCEPTS } from '@/data/concepts'
import { PUBLIC_QUESTIONS, toEngineBank } from '@/data/publicQuestions'
import { demoScore, parseRecordedAnswerResult } from '@/features/assessment/orchestrate'

describe('frontend session helpers', () => {
  it('loads public bank without evaluation keys', () => {
    expect(PUBLIC_QUESTIONS.length).toBe(252)
    const sample = JSON.stringify(PUBLIC_QUESTIONS[0])
    expect(sample).not.toMatch(/correctOptionIds|rankingIdeal|explanation/)
  })

  it('advances a quick attempt with demo scores', () => {
    const bank = toEngineBank()
    let state = createInitialState({ mode: 'quick', targetLevel: 'senior', bank, concepts: CONCEPTS })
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

  it('parses score from attempt_answer.result jsonb (not top-level columns)', () => {
    const fallback = { questionId: 'q-apis-design-l1-a', type: 'single' as const, level: 1 as const }
    // Bug shape: row has no top-level score; safe fields nest under result.
    const row = {
      id: 12,
      attempt_id: 2,
      question_id: 'q-apis-design-l1-a',
      response: { selectedId: 'b' },
      result: {
        status: 'scored',
        questionId: 'q-apis-design-l1-a',
        type: 'single',
        level: 1,
        score: 1,
        passed: true,
        engineVersion: '0.1.0-stage3',
      },
    }
    const parsed = parseRecordedAnswerResult(row, fallback)
    expect(parsed.score).toBe(1)
    expect(parsed.passed).toBe(true)

    // Pre-fix bug: reading row.score directly → 0 for every answer.
    expect(Number((row as { score?: number }).score ?? 0)).toBe(0)
  })

  it(' tolerates array-wrapped RPC payloads and missing scores', () => {
    const fallback = { questionId: 'q-x', type: 'single' as const, level: 1 as const }
    const parsed = parseRecordedAnswerResult(
      [{ result: { status: 'recorded_unscored', questionId: 'q-x' } }],
      fallback,
    )
    expect(parsed.score).toBe(0)
    expect(parsed.passed).toBe(false)
  })
})
