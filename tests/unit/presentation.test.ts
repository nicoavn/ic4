import { describe, expect, it } from 'vitest'
import { presentedOptionIds, rankingStartOrder } from '@/features/assessment/presentation'
import publicBank from '@/data/public-bank.json'
import bank from '../../content/question-bank/bank.json'

describe('question presentation', () => {
  it('shuffles displayed options per attempt and not identity', () => {
    const ids = ['a', 'b', 'c', 'd']
    const a = presentedOptionIds(ids, 'attempt-1', 'q-x')
    const b = presentedOptionIds(ids, 'attempt-2', 'q-x')
    expect(a).not.toEqual(ids)
    expect(presentedOptionIds(ids, 'attempt-1', 'q-x')).toEqual(a)
    expect(a.join() === b.join() && a.join() === ids.join()).toBe(false)
  })

  it('starts ranking off the stored option order', () => {
    const ranking = publicBank.questions.filter((q) => q.type === 'ranking')
    expect(ranking.length).toBe(159)
    for (const q of ranking) {
      const stored = q.options.map((o) => o.id)
      const start = rankingStartOrder(stored, 'attempt-rank', q.id, q.rankStart)
      expect(start).not.toEqual(q.rankStart ?? stored)
    }
  })

  it('never stores ranking options already in ideal order', () => {
    for (const q of bank.questions) {
      if (q.type !== 'ranking') continue
      expect(q.options.map((o) => o.id).join(',')).not.toBe(q.evaluation.rankingIdeal.join(','))
    }
  })

  it('never starts a ranking item on a rotation of the ideal order', () => {
    for (const q of bank.questions) {
      if (q.type !== 'ranking') continue
      const stored = q.options.map((o) => o.id)
      const start = rankingStartOrder(stored, 'attempt-rank', q.id, q.rankStart)
      const ideal = q.evaluation.rankingIdeal
      const rotations = ideal.map((_, i) => ideal.slice(i).concat(ideal.slice(0, i)).join(','))
      expect(rotations).not.toContain(start.join(','))
    }
  })
})
