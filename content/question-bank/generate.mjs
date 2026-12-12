/**
 * Generates bank.json + seeds/question-bank.sql from authored packs.
 * Run: node content/question-bank/generate.mjs
 *
 * Packs live in packs.json — each topic has interview-style scenario stems
 * and full-sentence options (not template fragments).
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const here = dirname(fileURLToPath(import.meta.url))
const BANK_VERSION = '1.1.0'

/** @typedef {{
 *  id: string, groupId: string, title: string, context: string,
 *  single: { prompt: string, correct: string, wrongs: string[], expl: string },
 *  assumption: { prompt: string, bad: string, goods: string[], expl: string },
 *  multi: { prompt: string, goods: string[], bad: string, expl: string },
 *  weighted: { prompt: string, best: string, good: string, weak: string, bad: string, expl: string },
 *  rank: { prompt: string, steps: string[], expl: string }
 * }} Pack */

/** @type {Pack[]} */
const packs = JSON.parse(readFileSync(join(here, 'packs.json'), 'utf8'))

if (packs.length !== 42) {
  throw new Error(`expected 42 packs, got ${packs.length}`)
}

function slugPart(id) {
  return id.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function opt(id, label) {
  return { id, label }
}

function buildQuestions(pack, index) {
  const weightedType = index % 2 === 0 ? 'trade_off' : 'consequence'
  const base = {
    conceptGroupId: pack.groupId,
    subconceptId: pack.id,
    bankVersion: BANK_VERSION,
  }

  const q1 = {
    ...base,
    id: `q-${slugPart(pack.id)}-l1-a`,
    level: 1,
    type: 'single',
    prompt: pack.single.prompt,
    scenario: pack.context,
    options: [
      opt('a', pack.single.wrongs[0]),
      opt('b', pack.single.correct),
      opt('c', pack.single.wrongs[1]),
      opt('d', pack.single.wrongs[2]),
    ],
    evaluation: {
      correctOptionIds: ['b'],
      weights: {},
      rankingIdeal: null,
      scoringRules: {},
      explanation: pack.single.expl,
    },
  }

  const q2 = {
    ...base,
    id: `q-${slugPart(pack.id)}-l1-b`,
    level: 1,
    type: 'incorrect_assumption',
    prompt: pack.assumption.prompt,
    scenario: pack.context,
    options: [
      opt('a', pack.assumption.bad),
      opt('b', pack.assumption.goods[0]),
      opt('c', pack.assumption.goods[1]),
      opt('d', pack.assumption.goods[2]),
    ],
    evaluation: {
      correctOptionIds: ['a'],
      weights: {},
      rankingIdeal: null,
      scoringRules: {},
      explanation: pack.assumption.expl,
    },
  }

  const q3 = {
    ...base,
    id: `q-${slugPart(pack.id)}-l2-a`,
    level: 2,
    type: 'multi_select',
    prompt: pack.multi.prompt,
    scenario: pack.context,
    options: [
      opt('a', pack.multi.goods[0]),
      opt('b', pack.multi.goods[1]),
      opt('c', pack.multi.bad),
      opt('d', pack.multi.goods[2]),
    ],
    evaluation: {
      correctOptionIds: ['a', 'b', 'd'],
      weights: {},
      rankingIdeal: null,
      scoringRules: {},
      explanation: pack.multi.expl,
    },
  }

  const q4 = {
    ...base,
    id: `q-${slugPart(pack.id)}-l2-b`,
    level: 2,
    type: weightedType,
    prompt: pack.weighted.prompt,
    scenario: pack.context,
    options: [
      opt('a', pack.weighted.best),
      opt('b', pack.weighted.good),
      opt('c', pack.weighted.weak),
      opt('d', pack.weighted.bad),
    ],
    evaluation: {
      correctOptionIds: [],
      weights: { a: 1, b: 0.55, c: 0.2, d: -0.45 },
      rankingIdeal: null,
      scoringRules: {},
      explanation: pack.weighted.expl,
    },
  }

  const q5 = {
    ...base,
    id: `q-${slugPart(pack.id)}-l3-a`,
    level: 3,
    type: 'ranking',
    prompt: pack.rank.prompt,
    scenario: pack.context,
    options: [
      opt('a', pack.rank.steps[0]),
      opt('b', pack.rank.steps[1]),
      opt('c', pack.rank.steps[2]),
      opt('d', pack.rank.steps[3]),
    ],
    evaluation: {
      correctOptionIds: [],
      weights: {},
      rankingIdeal: ['a', 'b', 'c', 'd'],
      scoringRules: {},
      explanation: pack.rank.expl,
    },
  }

  return [q1, q2, q3, q4, q5]
}

const questions = packs.flatMap((pack, i) => buildQuestions(pack, i))
if (questions.length !== 210) throw new Error(`expected 210 questions, got ${questions.length}`)

const ids = new Set(questions.map((q) => q.id))
if (ids.size !== 210) throw new Error('duplicate question ids')

const types = new Set(questions.map((q) => q.type))
for (const t of ['single', 'multi_select', 'incorrect_assumption', 'trade_off', 'consequence', 'ranking']) {
  if (!types.has(t)) throw new Error(`missing type ${t}`)
}

// Guard against the old template-y stems leaking back in.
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
writeFileSync(
  join(root, 'content/question-bank/index.ts'),
  `import { readFileSync } from 'node:fs'\nimport path from 'node:path'\nimport { fileURLToPath } from 'node:url'\nimport { BankQuestionSchema, EXPECTED_QUESTION_COUNT, type BankQuestion } from './types'\n\nconst dir = path.dirname(fileURLToPath(import.meta.url))\nconst raw = JSON.parse(readFileSync(path.join(dir, 'bank.json'), 'utf8')) as {\n  bankVersion: string\n  questions: unknown[]\n}\n\nexport const bankVersion = raw.bankVersion\nexport const bankQuestions: BankQuestion[] = raw.questions.map((q) => BankQuestionSchema.parse(q))\n\nif (bankQuestions.length !== EXPECTED_QUESTION_COUNT) {\n  throw new Error(\`bank size \${bankQuestions.length} != \${EXPECTED_QUESTION_COUNT}\`)\n}\n`,
)

console.log(`wrote ${questions.length} questions; bankVersion=${BANK_VERSION}; types=${[...types].sort().join(',')}`)
