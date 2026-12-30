import { z } from 'zod'

/** Public question shape — never include evaluation keys or correct answers. */
export const PublicQuestionSchema = z.object({
  id: z.string().min(1),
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
  prompt: z.string().min(1),
  scenario: z.string().optional(),
  options: z.array(z.object({ id: z.string(), label: z.string() })).min(2),
  /** Public ranking presentation order; never the ideal key. */
  rankStart: z.array(z.string()).optional(),
})

export type PublicQuestion = z.infer<typeof PublicQuestionSchema>
