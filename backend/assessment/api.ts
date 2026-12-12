/**
 * Assessment session API — thin wrappers over Amplify Gen 3 RPCs / selects.
 * Keeps business progression logic out (Stage 3). Never requests evaluation tables.
 */

import type { createClient } from '@aws-amplifygen3/backend-client-js'
import {
  AssessmentAttemptSchema,
  assertNoEvaluationLeak,
  CreateAssessmentInputSchema,
  RecordAnswerInputSchema,
  type AssessmentAttempt,
  type CreateAssessmentInput,
  type RecordAnswerInput,
} from './contracts'
import { PublicQuestionSchema, type PublicQuestion } from './types'

type BackendClient = ReturnType<typeof createClient>

function asAttempt(row: unknown): AssessmentAttempt {
  const parsed = AssessmentAttemptSchema.parse(row)
  assertNoEvaluationLeak(parsed)
  return parsed
}

export async function createAssessmentAttempt(
  client: BackendClient,
  input: CreateAssessmentInput,
): Promise<AssessmentAttempt> {
  const parsed = CreateAssessmentInputSchema.parse(input)
  const { data, error } = await client.rpc('create_assessment_attempt', {
    p_mode: parsed.mode,
    p_target_level: parsed.targetLevel,
    p_config: parsed.config,
  })
  if (error) throw new Error(error.message ?? 'create_assessment_attempt failed')
  return asAttempt(Array.isArray(data) ? data[0] : data)
}

export async function listAssessmentAttempts(client: BackendClient): Promise<AssessmentAttempt[]> {
  const { data, error } = await client.rpc('list_assessment_attempts')
  if (error) throw new Error(error.message ?? 'list_assessment_attempts failed')
  const rows = (data ?? []) as unknown[]
  return rows.map(asAttempt)
}

export async function getAssessmentAttempt(
  client: BackendClient,
  attemptId: number | string,
): Promise<AssessmentAttempt | null> {
  const { data, error } = await client.rpc('get_assessment_attempt', {
    p_attempt_id: Number(attemptId),
  })
  if (error) throw new Error(error.message ?? 'get_assessment_attempt failed')
  const row = Array.isArray(data) ? data[0] : data
  if (!row) return null
  return asAttempt(row)
}

export async function resumeAssessmentAttempt(
  client: BackendClient,
  attemptId: number | string,
): Promise<AssessmentAttempt | null> {
  const { data, error } = await client.rpc('resume_assessment_attempt', {
    p_attempt_id: Number(attemptId),
  })
  if (error) throw new Error(error.message ?? 'resume_assessment_attempt failed')
  const row = Array.isArray(data) ? data[0] : data
  if (!row) return null
  return asAttempt(row)
}

export async function saveAssessmentState(
  client: BackendClient,
  attemptId: number | string,
  state: Record<string, unknown>,
): Promise<AssessmentAttempt> {
  const { data, error } = await client.rpc('save_assessment_state', {
    p_attempt_id: Number(attemptId),
    p_state: state,
  })
  if (error) throw new Error(error.message ?? 'save_assessment_state failed')
  return asAttempt(Array.isArray(data) ? data[0] : data)
}

export async function recordAttemptAnswer(
  client: BackendClient,
  input: RecordAnswerInput,
): Promise<unknown> {
  const parsed = RecordAnswerInputSchema.parse(input)
  const { data, error } = await client.rpc('record_attempt_answer', {
    p_attempt_id: Number(parsed.attemptId),
    p_question_id: parsed.questionId,
    p_response: parsed.response,
  })
  if (error) throw new Error(error.message ?? 'record_attempt_answer failed')
  assertNoEvaluationLeak(data)
  return data
}

/** Persist completed attempt with derived summary (no evaluation keys). */
export async function completeAssessmentAttempt(
  client: BackendClient,
  attemptId: number | string,
  state: Record<string, unknown>,
  summary: Record<string, unknown>,
): Promise<AssessmentAttempt> {
  assertNoEvaluationLeak(summary)
  const { data, error } = await client.rpc('complete_assessment_attempt', {
    p_attempt_id: Number(attemptId),
    p_state: state,
    p_summary: summary,
  })
  if (error) throw new Error(error.message ?? 'complete_assessment_attempt failed')
  return asAttempt(Array.isArray(data) ? data[0] : data)
}

/** Public question content only — never select from private.question_evaluation. */
export async function listPublicQuestions(client: BackendClient): Promise<PublicQuestion[]> {
  const { data, error } = await client
    .from('question')
    .select('id, concept_group_id, subconcept_id, level, type, prompt, options')
  if (error) throw new Error(error.message ?? 'listPublicQuestions failed')

  return (data ?? []).map((row) =>
    PublicQuestionSchema.parse({
      id: row.id,
      conceptGroupId: row.concept_group_id,
      subconceptId: row.subconcept_id,
      level: row.level,
      type: row.type,
      prompt: row.prompt,
      options: row.options,
    }),
  )
}

export async function listConcepts(client: BackendClient): Promise<unknown[]> {
  const { data, error } = await client.rpc('list_concepts')
  if (error) throw new Error(error.message ?? 'list_concepts failed')
  assertNoEvaluationLeak(data)
  return (data ?? []) as unknown[]
}
