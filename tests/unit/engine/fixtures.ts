import type {
  ConceptMeta,
  EngineQuestion,
  QuestionEvaluation,
} from '@backend/assessment/engine'

export const concepts: ConceptMeta[] = [
  {
    id: 'caching',
    parentId: null,
    kind: 'group',
    title: 'Caching',
    studyPriority: 35,
    dependencies: [],
  },
  {
    id: 'caching.placement',
    parentId: 'caching',
    kind: 'subconcept',
    title: 'Cache placement',
    studyPriority: 35,
    dependencies: [],
  },
  {
    id: 'caching.invalidation',
    parentId: 'caching',
    kind: 'subconcept',
    title: 'Invalidation',
    studyPriority: 30,
    dependencies: ['caching.placement'],
  },
]

function q(
  partial: Omit<EngineQuestion, 'conceptGroupId' | 'optionIds'> & {
    optionIds?: string[]
    conceptGroupId?: string
  },
): EngineQuestion {
  return {
    conceptGroupId: partial.conceptGroupId ?? 'caching',
    optionIds: partial.optionIds ?? ['a', 'b', 'c', 'd'],
    id: partial.id,
    subconceptId: partial.subconceptId,
    level: partial.level,
    type: partial.type,
  }
}

export const bank: EngineQuestion[] = [
  q({ id: 'q-place-l1-a', subconceptId: 'caching.placement', level: 1, type: 'single' }),
  q({ id: 'q-place-l1-b', subconceptId: 'caching.placement', level: 1, type: 'single' }),
  q({ id: 'q-place-l2-a', subconceptId: 'caching.placement', level: 2, type: 'multi_select' }),
  q({ id: 'q-place-l2-b', subconceptId: 'caching.placement', level: 2, type: 'trade_off' }),
  q({ id: 'q-place-l3-a', subconceptId: 'caching.placement', level: 3, type: 'ranking' }),
  q({ id: 'q-inv-l1-a', subconceptId: 'caching.invalidation', level: 1, type: 'incorrect_assumption' }),
  q({ id: 'q-inv-l1-b', subconceptId: 'caching.invalidation', level: 1, type: 'consequence' }),
  q({ id: 'q-inv-l2-a', subconceptId: 'caching.invalidation', level: 2, type: 'multi_select' }),
  q({ id: 'q-inv-l2-b', subconceptId: 'caching.invalidation', level: 2, type: 'single' }),
  q({ id: 'q-inv-l3-a', subconceptId: 'caching.invalidation', level: 3, type: 'ranking' }),
]

export const evaluations: Record<string, QuestionEvaluation> = {
  'q-place-l1-a': {
    questionId: 'q-place-l1-a',
    correctOptionIds: ['b'],
    weights: {},
    rankingIdeal: null,
    scoringRules: {},
  },
  'q-place-l1-b': {
    questionId: 'q-place-l1-b',
    correctOptionIds: ['a'],
    weights: {},
    rankingIdeal: null,
    scoringRules: {},
  },
  'q-place-l2-a': {
    questionId: 'q-place-l2-a',
    correctOptionIds: ['a', 'c'],
    weights: {},
    rankingIdeal: null,
    scoringRules: {},
  },
  'q-place-l2-b': {
    questionId: 'q-place-l2-b',
    correctOptionIds: [],
    weights: { a: 1, b: 0.5, c: 0, d: -0.5 },
    rankingIdeal: null,
    scoringRules: {},
  },
  'q-place-l3-a': {
    questionId: 'q-place-l3-a',
    correctOptionIds: [],
    weights: {},
    rankingIdeal: ['a', 'b', 'c', 'd'],
    scoringRules: {},
  },
  'q-inv-l1-a': {
    questionId: 'q-inv-l1-a',
    correctOptionIds: ['c'],
    weights: {},
    rankingIdeal: null,
    scoringRules: {},
  },
  'q-inv-l1-b': {
    questionId: 'q-inv-l1-b',
    correctOptionIds: [],
    weights: { a: 1, b: 0.2, c: 0 },
    rankingIdeal: null,
    scoringRules: {},
  },
  'q-inv-l2-a': {
    questionId: 'q-inv-l2-a',
    correctOptionIds: ['b', 'd'],
    weights: {},
    rankingIdeal: null,
    scoringRules: {},
  },
  'q-inv-l2-b': {
    questionId: 'q-inv-l2-b',
    correctOptionIds: ['d'],
    weights: {},
    rankingIdeal: null,
    scoringRules: {},
  },
  'q-inv-l3-a': {
    questionId: 'q-inv-l3-a',
    correctOptionIds: [],
    weights: {},
    rankingIdeal: ['d', 'c', 'b', 'a'],
    scoringRules: {},
  },
}
