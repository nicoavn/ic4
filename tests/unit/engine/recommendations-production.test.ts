import { describe, expect, it } from 'vitest'
import { deriveRecommendations, diagnosticQuickQueue } from '@backend/assessment/engine'
import { CONCEPTS } from '@/data/concepts'
import { evaluateWeighted } from '@backend/assessment/engine'
import { bankQuestions } from '../../../content/question-bank/index.ts'

describe('production recommendations', () => {
  it('sorts weaker mastery ahead of milder misses', () => {
    const recs = deriveRecommendations(
      CONCEPTS,
      {
        'security.threats': {
          mastery: 18,
          confidence: 0.6,
          ceiling: 2,
          asked: 3,
          insufficientEvidence: false,
        },
        'caching.placement': {
          mastery: 19,
          confidence: 0.5,
          ceiling: 1,
          asked: 3,
          insufficientEvidence: false,
        },
        'caching.invalidation': {
          mastery: 0,
          confidence: 0.2,
          ceiling: 0,
          asked: 2,
          insufficientEvidence: false,
        },
        'cost-capacity.rightsizing': {
          mastery: 10,
          confidence: 0.3,
          ceiling: 1,
          asked: 1,
          insufficientEvidence: true,
        },
      },
      'senior',
    )
    const study = recs.filter((r) => r.bucket === 'study')
    expect(study[0]?.subconceptId).toBe('caching.invalidation')
    expect(study.findIndex((r) => r.subconceptId === 'caching.invalidation')).toBeLessThan(
      study.findIndex((r) => r.subconceptId === 'security.threats'),
    )
    expect(recs.some((r) => r.bucket === 'thin' && r.subconceptId === 'cost-capacity.rightsizing')).toBe(
      true,
    )
    expect(recs.some((r) => r.bucket === 'unassessed')).toBe(true)
    expect(recs.find((r) => r.subconceptId === 'caching.invalidation')?.dependsOn).toContain(
      'caching.placement',
    )
  })

  it('keeps Staff topics with ceiling 2 in the study list', () => {
    const recs = deriveRecommendations(
      CONCEPTS,
      {
        'security.authn': {
          mastery: 30,
          confidence: 0.7,
          ceiling: 2,
          asked: 4,
          insufficientEvidence: false,
        },
      },
      'staff',
    )
    expect(recs.find((r) => r.subconceptId === 'security.authn')?.bucket).toBe('study')
  })

  it('samples Quick across foundational groups, not alphabetical APIs+caching', () => {
    const queue = diagnosticQuickQueue(CONCEPTS)
    expect(queue).toHaveLength(6)
    expect(queue.some((id) => id.startsWith('apis.'))).toBe(false)
    expect(new Set(queue.map((id) => id.split('.')[0])).size).toBe(6)
  })
})

describe('production weighted bank', () => {
  it('lets every intended best option pass at >= 0.7', () => {
    for (const q of bankQuestions) {
      if (q.type !== 'trade_off' && q.type !== 'consequence') continue
      const best = Object.entries(q.evaluation.weights).sort((a, b) => b[1] - a[1])[0]![0]
      const score = evaluateWeighted(
        { selectedId: best },
        {
          questionId: q.id,
          correctOptionIds: q.evaluation.correctOptionIds,
          weights: q.evaluation.weights,
          rankingIdeal: q.evaluation.rankingIdeal,
          scoringRules: q.evaluation.scoringRules,
        },
      )
      expect(score).toBeGreaterThanOrEqual(0.7)
    }
  })
})
