import { PublicQuestionSchema, type PublicQuestion } from '@backend/assessment/types'
import type { EngineQuestion } from '@backend/assessment/engine'
import publicBank from '@/data/public-bank.json'

export const PUBLIC_BANK_VERSION = publicBank.bankVersion

export const PUBLIC_QUESTIONS: PublicQuestion[] = publicBank.questions.map((q) =>
  PublicQuestionSchema.parse(q),
)

export function toEngineBank(questions: PublicQuestion[] = PUBLIC_QUESTIONS): EngineQuestion[] {
  return questions.map((q) => ({
    id: q.id,
    conceptGroupId: q.conceptGroupId,
    subconceptId: q.subconceptId,
    level: q.level,
    type: q.type,
    optionIds: q.options.map((o) => o.id),
  }))
}

export function getPublicQuestion(id: string): PublicQuestion | undefined {
  return PUBLIC_QUESTIONS.find((q) => q.id === id)
}
