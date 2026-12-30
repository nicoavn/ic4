import { describe, expect, it } from 'vitest'
import { exportStudyGuideMarkdown, recsByBucket } from '@/features/study-guide/studyGuideModel'
import type { ResultSummary } from '@backend/assessment/engine'

const summary: ResultSummary = {
  overallMastery: 0.42,
  overallConfidence: 0.61,
  byGroup: {},
  bySubconcept: {
    'caching.invalidation': {
      mastery: 0,
      confidence: 0.2,
      ceiling: 0,
      asked: 2,
      insufficientEvidence: false,
    },
  },
  strengths: [],
  weaknesses: ['caching.invalidation'],
  insufficientEvidence: [],
  recommendations: [
    {
      subconceptId: 'caching.invalidation',
      title: 'Invalidation',
      priority: 70,
      reason: 'No demonstrated pass at level 1 yet.',
      mastery: 0,
      confidence: 0.2,
      dependsOn: ['caching.placement'],
      bucket: 'study',
      ceiling: 0,
      asked: 2,
    },
    {
      subconceptId: 'apis.design',
      title: 'API design',
      priority: 10,
      reason: 'Not assessed in this attempt — include it in a later run or study it directly.',
      mastery: 0,
      confidence: 0,
      dependsOn: ['networking.protocols'],
      bucket: 'unassessed',
      ceiling: 0,
      asked: 0,
    },
  ],
}

describe('study guide model', () => {
  it('splits recommendation buckets', () => {
    const sections = recsByBucket(summary)
    expect(sections.study[0]?.subconceptId).toBe('caching.invalidation')
    expect(sections.unassessed[0]?.subconceptId).toBe('apis.design')
  })

  it('exports notes, deps, done, target, and labeled scores', () => {
    const md = exportStudyGuideMarkdown({
      summary,
      meta: {
        attemptId: 'attempt-9',
        mode: 'quick',
        targetLevel: 'staff',
        scoringMode: 'local-demo',
        completedAt: '2026-12-30T18:00:00.000Z',
      },
      done: { 'attempt-9::caching.invalidation': true },
    })
    expect(md).toMatch(/0–1 normalized/)
    expect(md).toMatch(/Target: staff/)
    expect(md).toMatch(/\[x\] \*\*Invalidation\*\*/)
    expect(md).toMatch(/Depends on: Cache placement/)
    expect(md).toMatch(/What:/)
    expect(md).toMatch(/Practice:/)
    expect(md).toMatch(/Not assessed/)
  })
})
