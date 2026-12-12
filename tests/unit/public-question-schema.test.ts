import { describe, expect, it } from 'vitest'
import { PublicQuestionSchema } from '@backend/assessment/types'

describe('PublicQuestionSchema', () => {
  it('accepts a minimal public question', () => {
    const result = PublicQuestionSchema.safeParse({
      id: 'q-scaffold-1',
      conceptGroupId: 'networking',
      subconceptId: 'load-balancing',
      level: 1,
      type: 'single',
      prompt: 'Placeholder prompt',
      options: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
    })

    expect(result.success).toBe(true)
  })
})
