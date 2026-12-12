import { describe, expect, it } from 'vitest'
import {
  assertNoEvaluationLeak,
  CreateAssessmentInputSchema,
  FORBIDDEN_CLIENT_EVALUATION_KEYS,
} from '@backend/assessment/contracts'

describe('CreateAssessmentInputSchema', () => {
  it('defaults to comprehensive + senior', () => {
    const parsed = CreateAssessmentInputSchema.parse({})
    expect(parsed.mode).toBe('comprehensive')
    expect(parsed.targetLevel).toBe('senior')
  })

  it('rejects invalid mode', () => {
    expect(() => CreateAssessmentInputSchema.parse({ mode: 'blitz' })).toThrow()
  })
})

describe('assertNoEvaluationLeak', () => {
  it('allows public attempt payloads', () => {
    expect(() =>
      assertNoEvaluationLeak({
        id: 1,
        mode: 'comprehensive',
        state: { answeredQuestionIds: [] },
      }),
    ).not.toThrow()
  })

  it('flags forbidden evaluation keys', () => {
    for (const key of FORBIDDEN_CLIENT_EVALUATION_KEYS.slice(0, 3)) {
      expect(() => assertNoEvaluationLeak({ [key]: ['a'] })).toThrow(/Evaluation field leaked/)
    }
  })
})
