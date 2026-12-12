import { z } from 'zod'

/** Modes supported by create_assessment_attempt RPC. */
export const AssessmentModeSchema = z.enum(['quick', 'comprehensive', 'custom'])
export const TargetLevelSchema = z.enum(['mid', 'senior', 'staff'])
export const AttemptStatusSchema = z.enum(['in_progress', 'completed', 'abandoned'])

export const CreateAssessmentInputSchema = z.object({
  mode: AssessmentModeSchema.default('comprehensive'),
  targetLevel: TargetLevelSchema.default('senior'),
  config: z.record(z.string(), z.unknown()).default({}),
})

export const AssessmentAttemptSchema = z.object({
  id: z.union([z.number(), z.string()]),
  owner_id: z.string(),
  mode: AssessmentModeSchema,
  target_level: TargetLevelSchema,
  status: AttemptStatusSchema,
  config: z.record(z.string(), z.unknown()).optional().nullable(),
  state: z.record(z.string(), z.unknown()).optional().nullable(),
  summary: z.record(z.string(), z.unknown()).optional().nullable(),
  started_at: z.string().optional().nullable(),
  completed_at: z.string().optional().nullable(),
  updated_at: z.string().optional().nullable(),
})

export const RecordAnswerInputSchema = z.object({
  attemptId: z.union([z.number(), z.string()]),
  questionId: z.string().min(1),
  response: z.record(z.string(), z.unknown()),
})

/** Fields that must never appear in client-facing payloads. */
export const FORBIDDEN_CLIENT_EVALUATION_KEYS = [
  'correct_option_ids',
  'correctOptionIds',
  'ranking_ideal',
  'rankingIdeal',
  'weights',
  'scoring_rules',
  'scoringRules',
  'explanation',
] as const

export function assertNoEvaluationLeak(payload: unknown): void {
  const json = JSON.stringify(payload)
  for (const key of FORBIDDEN_CLIENT_EVALUATION_KEYS) {
    if (json.includes(`"${key}"`)) {
      throw new Error(`Evaluation field leaked to client payload: ${key}`)
    }
  }
}

export type CreateAssessmentInput = z.infer<typeof CreateAssessmentInputSchema>
export type AssessmentAttempt = z.infer<typeof AssessmentAttemptSchema>
export type RecordAnswerInput = z.infer<typeof RecordAnswerInputSchema>
