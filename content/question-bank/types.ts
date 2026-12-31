import { z } from 'zod'

export const BankOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(8),
})

export const BankQuestionSchema = z.object({
  id: z.string().regex(/^q-[a-z0-9.-]+-l[123]-[a-z]$/),
  conceptGroupId: z.string().min(1),
  subconceptId: z.string().min(1),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  type: z.enum([
    'single',
    'multi_select',
    'incorrect_assumption',
    'trade_off',
    'consequence',
    'ranking',
  ]),
  prompt: z.string().min(24),
  scenario: z.string().min(16),
  options: z.array(BankOptionSchema).min(4).max(6),
  rankStart: z.array(z.string()).optional(),
  bankVersion: z.string().min(1),
  evaluation: z.object({
    correctOptionIds: z.array(z.string()),
    weights: z.record(z.string(), z.number()),
    rankingIdeal: z.array(z.string()).nullable(),
    scoringRules: z.record(z.string(), z.unknown()),
    explanation: z.string().min(24),
  }),
})

export type BankQuestion = z.infer<typeof BankQuestionSchema>

export const BANK_VERSION = '1.3.0'
export const EXPECTED_QUESTION_COUNT = 477
export const EXPECTED_GROUPS = 14
export const EXPECTED_SUBCONCEPTS = 53
export const EXPECTED_PER_LEVEL = 3
