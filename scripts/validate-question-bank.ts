/**
 * Validates the Stage 4 question bank structure, IDs, options, evaluations,
 * type coverage, and curriculum alignment. Fails on placeholders.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import { allSubconcepts, CURRICULUM } from '../content/question-bank/curriculum.ts'
import {
  BANK_VERSION,
  BankQuestionSchema,
  EXPECTED_GROUPS,
  EXPECTED_QUESTION_COUNT,
  EXPECTED_SUBCONCEPTS,
} from '../content/question-bank/types.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PLACEHOLDER = /(TODO|TBD|placeholder|lorem ipsum|xxx|fix me)/i

const bank = JSON.parse(readFileSync(path.join(root, 'content/question-bank/bank.json'), 'utf8')) as {
  bankVersion: string
  questions: unknown[]
}

const errors: string[] = []

if (bank.bankVersion !== BANK_VERSION) {
  errors.push(`bankVersion ${bank.bankVersion} != ${BANK_VERSION}`)
}

if (CURRICULUM.length !== EXPECTED_GROUPS) {
  errors.push(`groups ${CURRICULUM.length} != ${EXPECTED_GROUPS}`)
}

const subs = allSubconcepts()
if (subs.length !== EXPECTED_SUBCONCEPTS) {
  errors.push(`subconcepts ${subs.length} != ${EXPECTED_SUBCONCEPTS}`)
}

const subIds = new Set(subs.map((s) => s.id))
const parsed = bank.questions.map((q, i) => {
  const r = BankQuestionSchema.safeParse(q)
  if (!r.success) {
    errors.push(`question[${i}] schema: ${r.error.message}`)
    return null
  }
  return r.data
})

const questions = parsed.filter((q): q is z.infer<typeof BankQuestionSchema> => q !== null)

if (questions.length !== EXPECTED_QUESTION_COUNT) {
  errors.push(`count ${questions.length} != ${EXPECTED_QUESTION_COUNT}`)
}

const ids = new Set<string>()
const typeCounts = new Map<string, number>()
const perSub = new Map<string, { l1: number; l2: number; l3: number }>()

for (const q of questions) {
  if (ids.has(q.id)) errors.push(`duplicate id ${q.id}`)
  ids.add(q.id)

  if (!subIds.has(q.subconceptId)) errors.push(`${q.id} unknown subconcept ${q.subconceptId}`)
  if (q.conceptGroupId !== q.subconceptId.split('.')[0] && !q.subconceptId.startsWith(`${q.conceptGroupId}.`)) {
    // group ids like cdn-edge / cost-capacity — subconcept starts with groupId.
    if (!q.subconceptId.startsWith(`${q.conceptGroupId}.`)) {
      errors.push(`${q.id} group/subconcept mismatch`)
    }
  }

  for (const text of [q.prompt, q.scenario, ...q.options.map((o) => o.label), q.evaluation.explanation]) {
    if (PLACEHOLDER.test(text)) errors.push(`${q.id} placeholder text: ${text.slice(0, 40)}`)
    if (text.trim().length < 8) errors.push(`${q.id} text too short`)
  }

  const optionIds = new Set(q.options.map((o) => o.id))
  if (optionIds.size !== q.options.length) errors.push(`${q.id} duplicate option ids`)

  typeCounts.set(q.type, (typeCounts.get(q.type) ?? 0) + 1)
  const bucket = perSub.get(q.subconceptId) ?? { l1: 0, l2: 0, l3: 0 }
  if (q.level === 1) bucket.l1 += 1
  if (q.level === 2) bucket.l2 += 1
  if (q.level === 3) bucket.l3 += 1
  perSub.set(q.subconceptId, bucket)

  if (q.type === 'single' || q.type === 'incorrect_assumption') {
    if (q.evaluation.correctOptionIds.length !== 1) errors.push(`${q.id} needs one correct option`)
    if (!optionIds.has(q.evaluation.correctOptionIds[0]!)) errors.push(`${q.id} correct id missing`)
  }
  if (q.type === 'multi_select') {
    if (q.evaluation.correctOptionIds.length < 2) errors.push(`${q.id} multi needs >=2 corrects`)
    for (const id of q.evaluation.correctOptionIds) {
      if (!optionIds.has(id)) errors.push(`${q.id} multi correct missing ${id}`)
    }
  }
  if (q.type === 'trade_off' || q.type === 'consequence') {
    if (Object.keys(q.evaluation.weights).length < 4) errors.push(`${q.id} weights incomplete`)
  }
  if (q.type === 'ranking') {
    if (!q.evaluation.rankingIdeal || q.evaluation.rankingIdeal.length !== q.options.length) {
      errors.push(`${q.id} rankingIdeal length mismatch`)
    } else {
      for (const id of q.evaluation.rankingIdeal) {
        if (!optionIds.has(id)) errors.push(`${q.id} ranking id missing ${id}`)
      }
    }
  }
}

for (const s of subs) {
  const b = perSub.get(s.id)
  if (!b) errors.push(`missing questions for ${s.id}`)
  else if (b.l1 !== 2 || b.l2 !== 2 || b.l3 !== 1) {
    errors.push(`${s.id} level counts ${JSON.stringify(b)} want l1:2 l2:2 l3:1`)
  }
}

for (const t of [
  'single',
  'multi_select',
  'incorrect_assumption',
  'trade_off',
  'consequence',
  'ranking',
]) {
  if (!typeCounts.get(t)) errors.push(`missing question type ${t}`)
}

const seedPath = path.join(root, 'seeds/question-bank.sql')
const seed = readFileSync(seedPath, 'utf8')
if (!seed.includes('insert into public.question')) errors.push('seed missing public.question insert')
if (!seed.includes('insert into private.question_evaluation')) {
  errors.push('seed missing private.question_evaluation insert')
}
if (!seed.includes('on conflict')) errors.push('seed not idempotent (missing on conflict)')
for (const id of [...ids].slice(0, 5)) {
  if (!seed.includes(id)) errors.push(`seed missing sample id ${id}`)
}

if (errors.length) {
  console.error('validate-question-bank failed:')
  for (const e of errors) console.error(` - ${e}`)
  process.exit(1)
}

console.log(
  `OK: ${questions.length} questions across ${perSub.size} subconcepts; types=${JSON.stringify(Object.fromEntries(typeCounts))}`,
)
