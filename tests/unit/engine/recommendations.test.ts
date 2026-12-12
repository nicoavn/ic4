import { describe, expect, it } from 'vitest'
import {
  buildResultSummary,
  createInitialState,
  emptySubconceptProgress,
} from '@backend/assessment/engine'
import { bank, concepts } from './fixtures'

describe('recommendations', () => {
  it('prioritizes weak subconcepts and respects dependency bias', () => {
    const state = createInitialState({
      mode: 'comprehensive',
      targetLevel: 'senior',
      bank,
      queue: ['caching.placement', 'caching.invalidation'],
    })
    state.subconcepts['caching.placement'] = {
      ...emptySubconceptProgress(),
      asked: 3,
      ceiling: 2,
      levelScores: { 1: [1, 1], 2: [0.9], 3: [] },
      mastery: 33,
      confidence: 0.8,
      done: true,
    }
    state.subconcepts['caching.invalidation'] = {
      ...emptySubconceptProgress(),
      asked: 2,
      ceiling: 0,
      levelScores: { 1: [0.2, 0.1], 2: [], 3: [] },
      mastery: 0,
      confidence: 0.3,
      done: true,
    }

    const summary = buildResultSummary(state, concepts)
    expect(summary.weaknesses).toContain('caching.invalidation')
    expect(summary.recommendations[0]?.subconceptId).toBe('caching.invalidation')
    expect(summary.recommendations.some((r) => r.dependsOn.includes('caching.placement'))).toBe(
      true,
    )
  })

  it('flags insufficient evidence separately', () => {
    const state = createInitialState({
      mode: 'quick',
      targetLevel: 'mid',
      bank,
      queue: ['caching.placement'],
    })
    state.subconcepts['caching.placement'] = {
      ...emptySubconceptProgress(),
      asked: 1,
      ceiling: 1,
      levelScores: { 1: [1], 2: [], 3: [] },
      mastery: 20,
      confidence: 0.4,
      done: true,
    }
    const summary = buildResultSummary(state, concepts)
    expect(summary.insufficientEvidence).toContain('caching.placement')
  })
})
