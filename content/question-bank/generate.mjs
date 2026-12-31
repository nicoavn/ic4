/**
 * Generates bank.json, public mirrors, seeds, frontend concepts, and study notes
 * from authored packs + curriculum metadata.
 * Run: node content/question-bank/generate.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const here = dirname(fileURLToPath(import.meta.url))
const BANK_VERSION = '1.3.0'
const LETTERS = ['a', 'b', 'c', 'd']

const corePacks = JSON.parse(readFileSync(join(here, 'packs.json'), 'utf8'))
const expansionPacks = JSON.parse(readFileSync(join(here, 'packs-expansion.json'), 'utf8'))
const retakes = JSON.parse(readFileSync(join(here, 'retakes.json'), 'utf8'))
const packs = [...corePacks, ...expansionPacks]
const curriculum = JSON.parse(readFileSync(join(here, 'curriculum-meta.json'), 'utf8'))
const notes = JSON.parse(readFileSync(join(here, 'notes.json'), 'utf8'))

if (packs.length !== curriculum.subconcepts.length) {
  throw new Error(`packs ${packs.length} != subconcepts ${curriculum.subconcepts.length}`)
}
for (const pack of packs) {
  if (!retakes[pack.id]) throw new Error(`missing retake pool for ${pack.id}`)
}

function slugPart(id) {
  return id.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function hashSeed(input) {
  let h = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle(arr, seed) {
  const next = [...arr]
  const rand = mulberry32(hashSeed(seed))
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1))
    const tmp = next[i]
    next[i] = next[j]
    next[j] = tmp
  }
  return next
}

function sameOrder(a, b) {
  return a.length === b.length && a.every((id, i) => id === b[i])
}

function rotations(seq) {
  return seq.map((_, i) => seq.slice(i).concat(seq.slice(0, i)))
}

function isRotationOf(order, ideal) {
  return rotations(ideal).some((rot) => sameOrder(order, rot))
}

function nonIdealRankStart(questionId, optionIds, rankingIdeal) {
  let start = shuffle(optionIds, `${questionId}::rankStart`)
  let guard = 0
  while ((isRotationOf(start, rankingIdeal) || sameOrder(start, rankingIdeal)) && guard < 24) {
    start = shuffle(optionIds, `${questionId}::rankStart::${guard}`)
    guard += 1
  }
  if (isRotationOf(start, rankingIdeal) || sameOrder(start, rankingIdeal)) {
    start = [...optionIds].reverse()
    if (isRotationOf(start, rankingIdeal)) start = [optionIds[1], optionIds[0], ...optionIds.slice(2)]
  }
  if (isRotationOf(start, rankingIdeal) || sameOrder(start, rankingIdeal)) {
    throw new Error(`${questionId} could not build a non-ideal rankStart`)
  }
  return start
}

function remapIds(originalIds, newOrderIds) {
  const map = {}
  newOrderIds.forEach((newId, i) => {
    map[originalIds[i]] = newId
  })
  return map
}

/**
 * Place authored options onto letters using a per-question permutation so
 * correct answers are not locked to one letter. Ranking stored order is never
 * the ideal order.
 */
function placeOptions(questionId, authored, kind) {
  const originalIds = authored.map((_, i) => LETTERS[i])
  let order = shuffle(originalIds, `${questionId}::place`)
  if (kind === 'ranking') {
    let guard = 0
    while (sameOrder(order, originalIds) && guard < 12) {
      order = shuffle(originalIds, `${questionId}::place::${guard}`)
      guard += 1
    }
    if (sameOrder(order, originalIds)) {
      order = [...originalIds.slice(1), originalIds[0]]
    }
  } else if (sameOrder(order, originalIds)) {
    order = [...originalIds.slice(1), originalIds[0]]
  }
  const options = order.map((srcId, i) => ({
    id: LETTERS[i],
    label: authored[originalIds.indexOf(srcId)],
  }))
  const map = remapIds(order, LETTERS)
  return { options, map, storedIds: options.map((o) => o.id) }
}

function mapEvalIds(ids, map) {
  return ids.map((id) => map[id])
}

function mapWeights(weights, map) {
  const next = {}
  for (const [id, w] of Object.entries(weights)) {
    next[map[id]] = w
  }
  return next
}

function buildRankQuestion(pack, suffix, rank, context) {
  const id = `q-${slugPart(pack.id)}-l3-${suffix}`
  const authored = rank.steps
  const { options, map } = placeOptions(id, authored, 'ranking')
  const rankingIdeal = mapEvalIds(['a', 'b', 'c', 'd'], map)
  const rankStart = nonIdealRankStart(id, options.map((o) => o.id), rankingIdeal)
  const orderedOptions = rankStart.map((oid) => options.find((o) => o.id === oid))
  return {
    conceptGroupId: pack.groupId,
    subconceptId: pack.id,
    bankVersion: BANK_VERSION,
    id,
    level: 3,
    type: 'ranking',
    prompt: rank.prompt,
    scenario: context,
    options: orderedOptions,
    rankStart,
    evaluation: {
      correctOptionIds: [],
      weights: {},
      rankingIdeal,
      scoringRules: {},
      explanation: rank.expl,
    },
  }
}

function buildQuestions(pack, index) {
  const weightedType = index % 2 === 0 ? 'trade_off' : 'consequence'
  const context = pack.context
  if (!pack.rankAlt) throw new Error(`${pack.id} missing rankAlt`)

  const q1id = `q-${slugPart(pack.id)}-l1-a`
  const q1place = placeOptions(q1id, [pack.single.wrongs[0], pack.single.correct, pack.single.wrongs[1], pack.single.wrongs[2]], 'single')
  const q1 = {
    conceptGroupId: pack.groupId,
    subconceptId: pack.id,
    bankVersion: BANK_VERSION,
    id: q1id,
    level: 1,
    type: 'single',
    prompt: pack.single.prompt,
    scenario: context,
    options: q1place.options,
    evaluation: {
      correctOptionIds: [q1place.map.b],
      weights: {},
      rankingIdeal: null,
      scoringRules: {},
      explanation: pack.single.expl,
    },
  }

  const q2id = `q-${slugPart(pack.id)}-l1-b`
  const q2place = placeOptions(q2id, [pack.assumption.bad, pack.assumption.goods[0], pack.assumption.goods[1], pack.assumption.goods[2]], 'assumption')
  const q2 = {
    conceptGroupId: pack.groupId,
    subconceptId: pack.id,
    bankVersion: BANK_VERSION,
    id: q2id,
    level: 1,
    type: 'incorrect_assumption',
    prompt: pack.assumption.prompt,
    scenario: context,
    options: q2place.options,
    evaluation: {
      correctOptionIds: [q2place.map.a],
      weights: {},
      rankingIdeal: null,
      scoringRules: {},
      explanation: pack.assumption.expl,
    },
  }

  const q3id = `q-${slugPart(pack.id)}-l2-a`
  const q3place = placeOptions(q3id, [pack.multi.goods[0], pack.multi.goods[1], pack.multi.bad, pack.multi.goods[2]], 'multi')
  const q3 = {
    conceptGroupId: pack.groupId,
    subconceptId: pack.id,
    bankVersion: BANK_VERSION,
    id: q3id,
    level: 2,
    type: 'multi_select',
    prompt: pack.multi.prompt,
    scenario: context,
    options: q3place.options,
    evaluation: {
      correctOptionIds: mapEvalIds(['a', 'b', 'd'], q3place.map),
      weights: {},
      rankingIdeal: null,
      scoringRules: {},
      explanation: pack.multi.expl,
    },
  }

  const q4id = `q-${slugPart(pack.id)}-l2-b`
  const q4place = placeOptions(q4id, [pack.weighted.best, pack.weighted.good, pack.weighted.weak, pack.weighted.bad], 'weighted')
  const q4 = {
    conceptGroupId: pack.groupId,
    subconceptId: pack.id,
    bankVersion: BANK_VERSION,
    id: q4id,
    level: 2,
    type: weightedType,
    prompt: pack.weighted.prompt,
    scenario: context,
    options: q4place.options,
    evaluation: {
      correctOptionIds: [],
      weights: mapWeights({ a: 1, b: 0.55, c: 0.2, d: -0.45 }, q4place.map),
      rankingIdeal: null,
      scoringRules: {},
      explanation: pack.weighted.expl,
    },
  }

  const q5 = buildRankQuestion(pack, 'a', pack.rank, context)
  const q6 = buildRankQuestion(pack, 'b', pack.rankAlt, context)
  return [q1, q2, q3, q4, q5, q6]
}

function buildRetakeQuestions(pack, index) {
  const retake = retakes[pack.id]
  const context = retake.context || pack.context
  const weightedType = index % 2 === 0 ? 'consequence' : 'trade_off'

  const q1id = `q-${slugPart(pack.id)}-l1-c`
  const q1place = placeOptions(q1id, [retake.single.wrongs[0], retake.single.correct, retake.single.wrongs[1], retake.single.wrongs[2]], 'single')
  const q1 = {
    conceptGroupId: pack.groupId,
    subconceptId: pack.id,
    bankVersion: BANK_VERSION,
    id: q1id,
    level: 1,
    type: 'single',
    prompt: retake.single.prompt,
    scenario: context,
    options: q1place.options,
    evaluation: {
      correctOptionIds: [q1place.map.b],
      weights: {},
      rankingIdeal: null,
      scoringRules: {},
      explanation: retake.single.expl,
    },
  }

  const q2id = `q-${slugPart(pack.id)}-l2-c`
  const q2place = placeOptions(q2id, [retake.weighted.best, retake.weighted.good, retake.weighted.weak, retake.weighted.bad], 'weighted')
  const q2 = {
    conceptGroupId: pack.groupId,
    subconceptId: pack.id,
    bankVersion: BANK_VERSION,
    id: q2id,
    level: 2,
    type: weightedType,
    prompt: retake.weighted.prompt,
    scenario: context,
    options: q2place.options,
    evaluation: {
      correctOptionIds: [],
      weights: mapWeights({ a: 1, b: 0.55, c: 0.2, d: -0.45 }, q2place.map),
      rankingIdeal: null,
      scoringRules: {},
      explanation: retake.weighted.expl,
    },
  }

  const q3 = buildRankQuestion(pack, 'c', retake.rank, context)
  return [q1, q2, q3]
}

const questions = packs.flatMap((pack, i) => [...buildQuestions(pack, i), ...buildRetakeQuestions(pack, i)])
const expectedCount = packs.length * 9
if (questions.length !== expectedCount) throw new Error(`expected ${expectedCount} questions, got ${questions.length}`)

const ids = new Set(questions.map((q) => q.id))
if (ids.size !== questions.length) throw new Error('duplicate question ids')

const types = new Set(questions.map((q) => q.type))
for (const t of ['single', 'multi_select', 'incorrect_assumption', 'trade_off', 'consequence', 'ranking']) {
  if (!types.has(t)) throw new Error(`missing type ${t}`)
}

for (const q of questions) {
  if (/^Regarding .+ which statement is most accurate\?$/i.test(q.prompt)) {
    throw new Error(`template stem still present: ${q.id}`)
  }
  for (const o of q.options) {
    if (!o.label || o.label.length < 12) {
      throw new Error(`option too short on ${q.id}: ${o.label}`)
    }
  }
}

function sqlStr(s) {
  return `'${String(s).replace(/'/g, "''")}'`
}

function sqlJson(v) {
  return sqlStr(JSON.stringify(v))
}

const questionSql = questions
  .map(
    (q) =>
      `  (${sqlStr(q.id)}, ${sqlStr(q.conceptGroupId)}, ${sqlStr(q.subconceptId)}, ${q.level}, ${sqlStr(q.type)}, ${sqlStr(q.prompt)}, ${sqlStr(q.scenario)}, ${sqlJson(q.options)}::jsonb, ${sqlStr(q.bankVersion)})`,
  )
  .join(',\n')

const evalRows = questions
  .map((q) => {
    const e = q.evaluation
    return `  (${sqlStr(q.id)}, ${sqlJson(e.correctOptionIds)}::jsonb, ${sqlJson(e.weights)}::jsonb, ${
      e.rankingIdeal ? `${sqlJson(e.rankingIdeal)}::jsonb` : 'null'
    }, ${sqlJson(e.scoringRules)}::jsonb, ${sqlStr(e.explanation)}, now())`
  })
  .join(',\n')

const seedFinal = `-- Question bank ${BANK_VERSION}: ${questions.length} questions + protected evaluation.
-- Idempotent. Generated by content/question-bank/generate.mjs — do not hand-edit.

insert into public.question (
  id, concept_group_id, subconcept_id, level, type, prompt, scenario, options, bank_version
) values
${questionSql}
on conflict (id) do update set
  concept_group_id = excluded.concept_group_id,
  subconcept_id = excluded.subconcept_id,
  level = excluded.level,
  type = excluded.type,
  prompt = excluded.prompt,
  scenario = excluded.scenario,
  options = excluded.options,
  bank_version = excluded.bank_version;

insert into private.question_evaluation (
  question_id, correct_option_ids, weights, ranking_ideal, scoring_rules, explanation, updated_at
) values
${evalRows}
on conflict (question_id) do update set
  correct_option_ids = excluded.correct_option_ids,
  weights = excluded.weights,
  ranking_ideal = excluded.ranking_ideal,
  scoring_rules = excluded.scoring_rules,
  explanation = excluded.explanation,
  updated_at = now();
`

const publicQuestions = questions.map(({ evaluation: _e, ...pub }) => pub)

function writeCurriculumSeed() {
  const groups = curriculum.groups
  const subs = curriculum.subconcepts
  const groupRows = groups
    .map(
      (g, i) =>
        `  (${sqlStr(g.id)}, null, 'group', ${sqlStr(g.title)}, ${sqlStr(g.description)}, ${i + 1}, ${g.studyPriority}, ${sqlJson(g.dependencies)}::jsonb)`,
    )
    .join(',\n')
  const subRows = subs
    .map((s) => {
      const sort = subs.filter((x) => x.parentId === s.parentId).findIndex((x) => x.id === s.id) + 1
      return `  (${sqlStr(s.id)}, ${sqlStr(s.parentId)}, 'subconcept', ${sqlStr(s.title)}, ${sqlStr(s.description)}, ${sort}, ${s.studyPriority}, ${sqlJson(s.dependencies)}::jsonb)`
    })
    .join(',\n')

  return `-- Curriculum shell: ${groups.length} concept groups and ${subs.length} subconcepts.
-- Idempotent. Generated by content/question-bank/generate.mjs — do not hand-edit.
-- Question bank: also run seeds/question-bank.sql

insert into public.concept (id, parent_id, kind, title, description, sort_order, study_priority, dependencies)
values
${groupRows}
on conflict (id) do update set
  title = excluded.title,
  description = excluded.description,
  sort_order = excluded.sort_order,
  study_priority = excluded.study_priority,
  dependencies = excluded.dependencies;

insert into public.concept (id, parent_id, kind, title, description, sort_order, study_priority, dependencies)
values
${subRows}
on conflict (id) do update set
  parent_id = excluded.parent_id,
  title = excluded.title,
  description = excluded.description,
  sort_order = excluded.sort_order,
  study_priority = excluded.study_priority,
  dependencies = excluded.dependencies;
`
}

function writeConceptsTs() {
  const rows = [
    ...curriculum.groups.map((g) => ({
      id: g.id,
      parentId: null,
      kind: 'group',
      title: g.title,
      studyPriority: g.studyPriority,
      dependencies: g.dependencies,
      description: g.description,
    })),
    ...curriculum.subconcepts.map((s) => ({
      id: s.id,
      parentId: s.parentId,
      kind: 'subconcept',
      title: s.title,
      studyPriority: s.studyPriority,
      dependencies: s.dependencies,
      description: s.description,
      focus: s.focus,
    })),
  ]
  const body = rows
    .map((c) => {
      const parent = c.parentId === null ? 'null' : `'${c.parentId}'`
      const deps = JSON.stringify(c.dependencies)
      const desc = c.description ? `, description: ${JSON.stringify(c.description)}` : ''
      const focus = c.focus ? `, focus: ${JSON.stringify(c.focus)}` : ''
      return `  { id: '${c.id}', parentId: ${parent}, kind: '${c.kind}', title: ${JSON.stringify(c.title)}, studyPriority: ${c.studyPriority}, dependencies: ${deps}${desc}${focus} },`
    })
    .join('\n')
  return `import type { ConceptMeta } from '@backend/assessment/engine'

/** Generated from content/question-bank/curriculum-meta.json — safe for the browser. */
export const CONCEPTS: ConceptMeta[] = [
${body}
]

export const CONCEPT_GROUPS = CONCEPTS.filter((c) => c.kind === 'group')

export function conceptTitle(id: string): string {
  return CONCEPTS.find((c) => c.id === id)?.title ?? id
}

export function conceptMeta(id: string): ConceptMeta | undefined {
  return CONCEPTS.find((c) => c.id === id)
}
`
}

mkdirSync(join(root, 'seeds'), { recursive: true })
writeFileSync(join(root, 'content/question-bank/bank.json'), JSON.stringify({ bankVersion: BANK_VERSION, questions }, null, 2))
writeFileSync(
  join(root, 'content/question-bank/public-bank.json'),
  JSON.stringify({ bankVersion: BANK_VERSION, questions: publicQuestions }, null, 2),
)
mkdirSync(join(root, 'src/data'), { recursive: true })
writeFileSync(
  join(root, 'src/data/public-bank.json'),
  JSON.stringify({ bankVersion: BANK_VERSION, questions: publicQuestions }, null, 2),
)
writeFileSync(join(root, 'seeds/question-bank.sql'), seedFinal)
writeFileSync(join(root, 'seed.sql'), writeCurriculumSeed())
writeFileSync(join(root, 'src/data/concepts.ts'), writeConceptsTs())
const notesWithPractice = {}
for (const [id, note] of Object.entries(notes)) {
  const practice = publicQuestions
    .filter((q) => q.subconceptId === id && (q.level === 1 || q.level === 2))
    .slice(0, 2)
    .map((q) => ({ questionId: q.id, prompt: q.prompt, scenario: q.scenario }))
  notesWithPractice[id] = { ...note, practice }
}
writeFileSync(join(root, 'content/question-bank/notes.public.json'), JSON.stringify({ bankVersion: BANK_VERSION, notes: notesWithPractice }, null, 2))
writeFileSync(join(root, 'src/data/study-notes.json'), JSON.stringify({ bankVersion: BANK_VERSION, notes: notesWithPractice }, null, 2))
writeFileSync(
  join(root, 'content/question-bank/index.ts'),
  `import { readFileSync } from 'node:fs'\nimport path from 'node:path'\nimport { fileURLToPath } from 'node:url'\nimport { BankQuestionSchema, EXPECTED_QUESTION_COUNT, type BankQuestion } from './types'\n\nconst dir = path.dirname(fileURLToPath(import.meta.url))\nconst raw = JSON.parse(readFileSync(path.join(dir, 'bank.json'), 'utf8')) as {\n  bankVersion: string\n  questions: unknown[]\n}\n\nexport const bankVersion = raw.bankVersion\nexport const bankQuestions: BankQuestion[] = raw.questions.map((q) => BankQuestionSchema.parse(q))\n\nif (bankQuestions.length !== EXPECTED_QUESTION_COUNT) {\n  throw new Error(\`bank size \${bankQuestions.length} != \${EXPECTED_QUESTION_COUNT}\`)\n}\n`,
)

console.log(`wrote ${questions.length} questions; bankVersion=${BANK_VERSION}; types=${[...types].sort().join(',')}`)
