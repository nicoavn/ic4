import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BankQuestionSchema, EXPECTED_QUESTION_COUNT, type BankQuestion } from './types'

const dir = path.dirname(fileURLToPath(import.meta.url))
const raw = JSON.parse(readFileSync(path.join(dir, 'bank.json'), 'utf8')) as {
  bankVersion: string
  questions: unknown[]
}

export const bankVersion = raw.bankVersion
export const bankQuestions: BankQuestion[] = raw.questions.map((q) => BankQuestionSchema.parse(q))

if (bankQuestions.length !== EXPECTED_QUESTION_COUNT) {
  throw new Error(`bank size ${bankQuestions.length} != ${EXPECTED_QUESTION_COUNT}`)
}
