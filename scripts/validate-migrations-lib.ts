import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

export type MigrationValidationResult = {
  files: string[]
  groups: number
  subconcepts: number
  errors: string[]
}

const requiredTables = [
  'public.concept',
  'public.question',
  'private.question_evaluation',
  'public.assessment_attempt',
  'public.attempt_answer',
]

const requiredPolicies = [
  'concept_select_authenticated',
  'question_select_authenticated',
  'assessment_attempt_select_own',
  'assessment_attempt_insert_own',
  'assessment_attempt_update_own',
  'attempt_answer_select_own',
  'attempt_answer_insert_own',
  'attempt_answer_update_own',
]

const requiredRpcs = [
  'create_assessment_attempt',
  'list_assessment_attempts',
  'get_assessment_attempt',
  'resume_assessment_attempt',
  'save_assessment_state',
  'record_attempt_answer',
  'complete_assessment_attempt',
  'list_concepts',
]

const requiredPrivateFns = ['private.score_response', 'private.clamp01']

const forbiddenPatterns: Array<{ name: string; pattern: RegExp }> = [
  {
    name: 'grant on private.question_evaluation to authenticated',
    pattern: /grant\s+[^;]*on\s+(table\s+)?private\.question_evaluation[^;]*to\s+authenticated/i,
  },
  {
    name: 'grant on private.question_evaluation to anon',
    pattern: /grant\s+[^;]*on\s+(table\s+)?private\.question_evaluation[^;]*to\s+anon/i,
  },
]

export function validateMigrations(root: string): MigrationValidationResult {
  const migrationsDir = path.join(root, 'migrations')
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort()

  const errors: string[] = []

  if (files.length === 0) {
    errors.push('No migration SQL files found')
  }

  for (const file of files) {
    if (!/^\d{14}_[\w]+\.sql$/.test(file)) {
      errors.push(`Invalid migration filename: ${file}`)
    }
  }

  const sql = files.map((f) => readFileSync(path.join(migrationsDir, f), 'utf8')).join('\n')

  for (const table of requiredTables) {
    if (!sql.includes(`create table ${table}`)) {
      errors.push(`Missing create table ${table}`)
    }
  }

  for (const table of [
    'public.concept',
    'public.question',
    'public.assessment_attempt',
    'public.attempt_answer',
  ]) {
    if (!sql.includes(`alter table ${table} enable row level security`)) {
      errors.push(`Missing RLS enable for ${table}`)
    }
  }

  for (const policy of requiredPolicies) {
    if (!sql.includes(`"${policy}"`)) {
      errors.push(`Missing policy ${policy}`)
    }
  }

  for (const rpc of requiredRpcs) {
    if (!sql.includes(`function public.${rpc}`)) {
      errors.push(`Missing RPC public.${rpc}`)
    }
  }

  for (const fn of requiredPrivateFns) {
    if (!sql.includes(`function ${fn}`)) {
      errors.push(`Missing helper ${fn}`)
    }
  }

  if (!sql.includes('create schema if not exists private')) {
    errors.push('Missing private schema for protected evaluation')
  }

  for (const forbidden of forbiddenPatterns) {
    if (forbidden.pattern.test(sql)) {
      errors.push(`Forbidden pattern present: ${forbidden.name}`)
    }
  }

  const seed = readFileSync(path.join(root, 'seed.sql'), 'utf8')
  const groups = (seed.match(/,\s*null,\s*'group'/g) ?? []).length
  const subconcepts = (seed.match(/,\s*'subconcept'/g) ?? []).length
  if (groups < 14) errors.push(`seed.sql expected >= 14 groups, found ${groups}`)
  if (subconcepts < 42) errors.push(`seed.sql expected >= 42 subconcepts, found ${subconcepts}`)

  return { files, groups, subconcepts, errors }
}
