import { describe, expect, it } from 'vitest'
import {
  MAX_QUESTIONS_PER_SUBCONCEPT,
  createInitialState,
  selectNextForSubconcept,
  startAttempt,
  submitAnswer,
} from '@backend/assessment/engine'
import { bank, concepts, evaluations } from './fixtures'

describe('selection + progression', () => {
  it('starts at level 1 and avoids repeats', () => {
    let state = createInitialState({
      mode: 'comprehensive',
      targetLevel: 'senior',
      bank,
      queue: ['caching.placement'],
    })
    state = startAttempt(state, bank)
    expect(state.currentQuestionId).toBe('q-place-l1-a')

    const q1 = bank.find((q) => q.id === state.currentQuestionId)!
    const step1 = submitAnswer({
      state,
      question: q1,
      evaluation: evaluations[q1.id]!,
      response: { selectedId: 'b' },
      bank,
      concepts,
    })
    state = step1.state
    expect(state.answeredQuestionIds).toContain('q-place-l1-a')
    expect(state.currentQuestionId).not.toBe('q-place-l1-a')
    // Confirmation alternative at L1
    expect(state.currentQuestionId).toBe('q-place-l1-b')
  })

  it('progresses L1 → L2 → L3 with confirmation', () => {
    let state = createInitialState({
      mode: 'comprehensive',
      targetLevel: 'senior',
      bank,
      queue: ['caching.placement'],
    })
    state = startAttempt(state, bank)

    const answers: Record<string, { selectedId?: string; selectedIds?: string[]; ranking?: string[] }> = {
      'q-place-l1-a': { selectedId: 'b' },
      'q-place-l1-b': { selectedId: 'a' },
      'q-place-l2-a': { selectedIds: ['a', 'c'] },
      'q-place-l2-b': { selectedIds: ['a', 'b'] },
      'q-place-l3-a': { ranking: ['a', 'b', 'c', 'd'] },
    }

    for (let i = 0; i < 10 && !state.completed && state.currentQuestionId; i += 1) {
      const q = bank.find((x) => x.id === state.currentQuestionId)!
      const out = submitAnswer({
        state,
        question: q,
        evaluation: evaluations[q.id]!,
        response: answers[q.id] as never,
        bank,
        concepts,
      })
      state = out.state
    }

    const progress = state.subconcepts['caching.placement']!
    expect(progress.ceiling).toBe(3)
    expect(progress.mastery).toBeGreaterThanOrEqual(35)
    expect(state.answeredQuestionIds.length).toBeLessThanOrEqual(MAX_QUESTIONS_PER_SUBCONCEPT)
  })

  it('enforces max 6 questions per subconcept', () => {
    let state = createInitialState({
      mode: 'comprehensive',
      targetLevel: 'senior',
      bank,
      queue: ['caching.placement'],
    })
    state = {
      ...state,
      subconcepts: {
        'caching.placement': {
          asked: 6,
          ceiling: 1,
          levelScores: { 1: [1], 2: [], 3: [] },
          pendingConfirmation: null,
          mastery: 20,
          confidence: 0.5,
          done: false,
        },
      },
    }
    expect(selectNextForSubconcept(state, 'caching.placement', bank)).toBeNull()
  })

  it('lets Staff prefer deeper unused items and rotates pools with itemSeed', () => {
    const deepBank = [
      ...bank,
      {
        id: 'q-place-l1-c',
        conceptGroupId: 'caching',
        subconceptId: 'caching.placement',
        level: 1 as const,
        type: 'single' as const,
        optionIds: ['a', 'b', 'c', 'd'],
      },
    ]
    let staff = createInitialState({
      mode: 'comprehensive',
      targetLevel: 'staff',
      bank: deepBank,
      queue: ['caching.placement'],
    })
    staff = startAttempt(staff, deepBank)
    expect(staff.currentQuestionId).toBe('q-place-l1-c')

    const seen = new Set<string>()
    for (const seed of ['attempt-a', 'attempt-b', 'attempt-c', 'attempt-d', 'attempt-e', 'attempt-f']) {
      const started = startAttempt(
        createInitialState({
          mode: 'comprehensive',
          targetLevel: 'senior',
          bank: deepBank,
          queue: ['caching.placement'],
          itemSeed: seed,
        }),
        deepBank,
      )
      expect(['q-place-l1-a', 'q-place-l1-b', 'q-place-l1-c']).toContain(started.currentQuestionId)
      if (started.currentQuestionId) seen.add(started.currentQuestionId)
    }
    expect(seen.size).toBeGreaterThan(1)
  })

  it('completes attempt and builds summary without evaluation leaks', () => {
    let state = createInitialState({
      mode: 'quick',
      targetLevel: 'mid',
      bank,
      queue: ['caching.invalidation'],
    })
    state = startAttempt(state, bank)

    while (!state.completed && state.currentQuestionId) {
      const q = bank.find((x) => x.id === state.currentQuestionId)!
      const response =
        q.type === 'ranking'
          ? { ranking: evaluations[q.id]!.rankingIdeal! }
          : q.type === 'multi_select'
            ? { selectedIds: evaluations[q.id]!.correctOptionIds }
            : q.type === 'trade_off' || q.type === 'consequence'
              ? { selectedIds: ['a'] }
              : { selectedId: evaluations[q.id]!.correctOptionIds[0]! }

      const out = submitAnswer({
        state,
        question: q,
        evaluation: evaluations[q.id]!,
        response,
        bank,
        concepts,
      })
      state = out.state
      if (out.summary) {
        const json = JSON.stringify(out.summary)
        expect(json).not.toMatch(/correct_option_ids|ranking_ideal|scoring_rules/)
        expect(out.summary.recommendations.length).toBeGreaterThanOrEqual(0)
      }
    }

    expect(state.completed).toBe(true)
  })
})
