import { describe, expect, it } from 'vitest'
import {
  evaluateAnswer,
  evaluateMultiSelect,
  evaluateRanking,
  evaluateSingle,
  evaluateWeighted,
  toSafeResult,
} from '@backend/assessment/engine'
import { bank, evaluations } from './fixtures'

describe('evaluation', () => {
  it('scores single select', () => {
    const q = bank.find((x) => x.id === 'q-place-l1-a')!
    expect(evaluateSingle({ selectedId: 'b' }, evaluations[q.id]!)).toBe(1)
    expect(evaluateSingle({ selectedId: 'a' }, evaluations[q.id]!)).toBe(0)
  })

  it('scores incorrect_assumption like single', () => {
    const q = bank.find((x) => x.id === 'q-inv-l1-a')!
    const result = evaluateAnswer(q, evaluations[q.id]!, { selectedId: 'c' })
    expect(result.passed).toBe(true)
    expect(result.score).toBe(1)
  })

  it('applies multi-select formula', () => {
    const evaln = evaluations['q-place-l2-a']!
    const options = ['a', 'b', 'c', 'd']
    expect(evaluateMultiSelect({ selectedIds: ['a', 'c'] }, evaln, options)).toBe(1)
    expect(evaluateMultiSelect({ selectedIds: ['a'] }, evaln, options)).toBeCloseTo(0.5)
    expect(evaluateMultiSelect({ selectedIds: ['a', 'c', 'b'] }, evaln, options)).toBeCloseTo(0.75)
  })

  it('scores weighted trade-off / consequence', () => {
    const evaln = evaluations['q-place-l2-b']!
    // Denominator is max positive weight (1); selecting the best option scores 1.
    expect(evaluateWeighted({ selectedIds: ['a'] }, evaln)).toBeCloseTo(1)
    expect(evaluateWeighted({ selectedIds: ['b'] }, evaln)).toBeCloseTo(0.5)
    expect(evaluateWeighted({ selectedIds: ['a', 'b'] }, evaln)).toBeCloseTo(1)
    expect(evaluateWeighted({ selectedIds: ['d'] }, evaln)).toBe(0)
  })

  it('scores ranking by normalized footrule distance', () => {
    const evaln = evaluations['q-place-l3-a']!
    expect(evaluateRanking({ ranking: ['a', 'b', 'c', 'd'] }, evaln)).toBe(1)
    expect(evaluateRanking({ ranking: ['d', 'c', 'b', 'a'] }, evaln)).toBe(0)
    expect(evaluateRanking({ ranking: ['a', 'b', 'd', 'c'] }, evaln)).toBeGreaterThan(0.5)
  })

  it('safe result omits evaluation keys', () => {
    const q = bank.find((x) => x.id === 'q-place-l1-a')!
    const result = evaluateAnswer(q, evaluations[q.id]!, { selectedId: 'b' })
    const safe = JSON.stringify(toSafeResult(result))
    expect(safe).not.toMatch(/correct|weight|rankingIdeal|explanation/i)
  })
})
