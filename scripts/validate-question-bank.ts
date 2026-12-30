/**
 * Validates question bank structure, mirrors, metadata, scoring honesty,
 * ranking presentation, and curriculum alignment.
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
  EXPECTED_PER_LEVEL,
  EXPECTED_QUESTION_COUNT,
  EXPECTED_SUBCONCEPTS,
} from '../content/question-bank/types.ts'
import { evaluateWeighted } from '../backend/assessment/engine/evaluation.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PLACEHOLDER = /(TODO|TBD|placeholder|lorem ipsum|xxx|fix me)/i
const JOKE = /(thermostat|favorite color|logo color|chassis LED|wallpaper|poetic|editor theme|stylish the architecture|buzzword trends)/i
const ROOT_SUBCONCEPTS = new Set(['networking.latency-throughput', 'storage.durability'])

function readJson(rel: string) {
  return JSON.parse(readFileSync(path.join(root, rel), 'utf8'))
}

const bank = readJson('content/question-bank/bank.json') as {
  bankVersion: string
  questions: unknown[]
}
const publicBank = readJson('content/question-bank/public-bank.json') as {
  bankVersion: string
  questions: Array<Record<string, unknown>>
}
const srcPublic = readJson('src/data/public-bank.json') as {
  bankVersion: string
  questions: Array<Record<string, unknown>>
}
const curriculumMeta = readJson('content/question-bank/curriculum-meta.json') as {
  groups: Array<{ id: string; studyPriority: number; description: string; dependencies: string[] }>
  subconcepts: Array<{
    id: string
    studyPriority: number
    description: string
    dependencies: string[]
    title: string
  }>
}
const notes = readJson('content/question-bank/notes.json') as Record<string, unknown>
const conceptsTs = readFileSync(path.join(root, 'src/data/concepts.ts'), 'utf8')
const seedCurriculum = readFileSync(path.join(root, 'seed.sql'), 'utf8')
const seedQuestions = readFileSync(path.join(root, 'seeds/question-bank.sql'), 'utf8')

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
const singleKeys = new Set<string>()
const assumptionKeys = new Set<string>()
const weightedBest = new Set<string>()
const multiKeys = new Set<string>()

for (const q of questions) {
  if (ids.has(q.id)) errors.push(`duplicate id ${q.id}`)
  ids.add(q.id)

  if (!subIds.has(q.subconceptId)) errors.push(`${q.id} unknown subconcept ${q.subconceptId}`)
  if (!q.subconceptId.startsWith(`${q.conceptGroupId}.`)) {
    errors.push(`${q.id} group/subconcept mismatch`)
  }

  for (const text of [q.prompt, q.scenario, ...q.options.map((o) => o.label), q.evaluation.explanation]) {
    if (PLACEHOLDER.test(text)) errors.push(`${q.id} placeholder text: ${text.slice(0, 40)}`)
    if (text.trim().length < 8) errors.push(`${q.id} text too short`)
    if (JOKE.test(text)) errors.push(`${q.id} joke distractor/text: ${text.slice(0, 60)}`)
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
    if (q.type === 'single') singleKeys.add(q.evaluation.correctOptionIds[0]!)
    else assumptionKeys.add(q.evaluation.correctOptionIds[0]!)
  }
  if (q.type === 'multi_select') {
    if (q.evaluation.correctOptionIds.length < 2) errors.push(`${q.id} multi needs >=2 corrects`)
    for (const id of q.evaluation.correctOptionIds) {
      if (!optionIds.has(id)) errors.push(`${q.id} multi correct missing ${id}`)
    }
    multiKeys.add([...q.evaluation.correctOptionIds].sort().join(','))
  }
  if (q.type === 'trade_off' || q.type === 'consequence') {
    if (Object.keys(q.evaluation.weights).length < 4) errors.push(`${q.id} weights incomplete`)
    const weights = q.evaluation.weights
    const bestId = Object.entries(weights).sort((a, b) => b[1] - a[1])[0]?.[0]
    if (!bestId) errors.push(`${q.id} missing best weight`)
    else {
      weightedBest.add(bestId)
      const score = evaluateWeighted({ selectedId: bestId }, {
        questionId: q.id,
        correctOptionIds: q.evaluation.correctOptionIds,
        weights,
        rankingIdeal: q.evaluation.rankingIdeal,
        scoringRules: q.evaluation.scoringRules,
      })
      if (score < 0.7) errors.push(`${q.id} best weighted option scores ${score} < 0.7`)
    }
  }
  if (q.type === 'ranking') {
    if (!q.evaluation.rankingIdeal || q.evaluation.rankingIdeal.length !== q.options.length) {
      errors.push(`${q.id} rankingIdeal length mismatch`)
    } else {
      for (const id of q.evaluation.rankingIdeal) {
        if (!optionIds.has(id)) errors.push(`${q.id} ranking id missing ${id}`)
      }
      const stored = q.options.map((o) => o.id)
      if (stored.join(',') === q.evaluation.rankingIdeal.join(',')) {
        errors.push(`${q.id} stored option order equals rankingIdeal`)
      }
      const start = q.rankStart ?? stored
      const rotations = q.evaluation.rankingIdeal.map((_, i) =>
        q.evaluation.rankingIdeal!.slice(i).concat(q.evaluation.rankingIdeal!.slice(0, i)).join(','),
      )
      if (rotations.includes(start.join(','))) {
        errors.push(`${q.id} rankStart is a rotation of rankingIdeal`)
      }
    }
  }
}

if (singleKeys.size < 3) errors.push(`single-select keys lack letter diversity: ${[...singleKeys]}`)
if (assumptionKeys.size < 3) errors.push(`assumption keys lack letter diversity: ${[...assumptionKeys]}`)
if (weightedBest.size < 3) errors.push(`weighted best keys lack letter diversity: ${[...weightedBest]}`)
if (multiKeys.size < 3) errors.push(`multi-select keys lack set diversity: ${[...multiKeys]}`)

for (const s of subs) {
  const b = perSub.get(s.id)
  if (!b) errors.push(`missing questions for ${s.id}`)
  else if (b.l1 !== EXPECTED_PER_LEVEL || b.l2 !== EXPECTED_PER_LEVEL || b.l3 !== EXPECTED_PER_LEVEL) {
    errors.push(`${s.id} level counts ${JSON.stringify(b)} want l1:${EXPECTED_PER_LEVEL} l2:${EXPECTED_PER_LEVEL} l3:${EXPECTED_PER_LEVEL}`)
  }
  if (!notes[s.id]) errors.push(`missing study notes for ${s.id}`)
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

if (publicBank.questions.length !== questions.length) errors.push('public-bank count mismatch')
if (srcPublic.questions.length !== questions.length) errors.push('src public-bank count mismatch')
if (JSON.stringify(publicBank) !== JSON.stringify(srcPublic)) {
  errors.push('src/data/public-bank.json != content public-bank.json')
}

const leak = /correctOptionIds|rankingIdeal|"evaluation"|explanation|"weights"/
for (const q of srcPublic.questions) {
  const json = JSON.stringify(q)
  if (leak.test(json)) errors.push(`public question ${String(q.id)} leaks evaluation fields`)
  if ('evaluation' in q) errors.push(`public question ${String(q.id)} includes evaluation`)
}

const publicById = new Map(publicBank.questions.map((q) => [String(q.id), q]))
for (const q of questions) {
  const pub = publicById.get(q.id)
  if (!pub) {
    errors.push(`public mirror missing ${q.id}`)
    continue
  }
  if (pub.prompt !== q.prompt || pub.scenario !== q.scenario) {
    errors.push(`public mirror drift ${q.id}`)
  }
}

if (!seedQuestions.includes('insert into public.question')) errors.push('seed missing public.question insert')
if (!seedQuestions.includes('insert into private.question_evaluation')) {
  errors.push('seed missing private.question_evaluation insert')
}
if (!seedQuestions.includes('on conflict')) errors.push('seed not idempotent (missing on conflict)')
for (const id of ids) {
  if (!seedQuestions.includes(`'${id}'`) && !seedQuestions.includes(id)) {
    errors.push(`question seed missing id ${id}`)
  }
}

for (const g of curriculumMeta.groups) {
  if (!conceptsTs.includes(`id: '${g.id}'`)) errors.push(`concepts.ts missing group ${g.id}`)
  if (!conceptsTs.includes(`studyPriority: ${g.studyPriority}`)) {
    // too weak; check per-id below
  }
  if (!seedCurriculum.includes(`'${g.id}'`)) errors.push(`seed.sql missing group ${g.id}`)
}
for (const s of curriculumMeta.subconcepts) {
  if (!s.dependencies.length && !ROOT_SUBCONCEPTS.has(s.id)) {
    errors.push(`${s.id} has empty subconcept dependencies`)
  }
  if (!s.description) errors.push(`${s.id} missing description`)
  const conceptLine = conceptsTs.split('\n').find((line) => line.includes(`id: '${s.id}'`))
  if (!conceptLine) errors.push(`concepts.ts missing ${s.id}`)
  else {
    if (!conceptLine.includes(`studyPriority: ${s.studyPriority}`)) {
      errors.push(`concepts.ts studyPriority drift ${s.id}`)
    }
    if (!conceptLine.includes(JSON.stringify(s.description))) {
      errors.push(`concepts.ts description drift ${s.id}`)
    }
    if (!conceptLine.includes(JSON.stringify(s.dependencies))) {
      errors.push(`concepts.ts dependencies drift ${s.id}`)
    }
  }
  if (!seedCurriculum.includes(`'${s.id}'`)) errors.push(`seed.sql missing ${s.id}`)
  const seedLine = seedCurriculum.split('\n').find((line) => line.includes(`'${s.id}'`))
  if (seedLine) {
    if (!seedLine.includes(`, ${s.studyPriority},`)) errors.push(`seed.sql studyPriority drift ${s.id}`)
    if (!seedLine.includes(JSON.stringify(s.dependencies))) errors.push(`seed.sql dependencies drift ${s.id}`)
  }
}

if (errors.length) {
  console.error('validate-question-bank failed:')
  for (const e of errors) console.error(` - ${e}`)
  process.exit(1)
}

console.log(
  `OK: ${questions.length} questions across ${perSub.size} subconcepts; types=${JSON.stringify(Object.fromEntries(typeCounts))}`,
)
