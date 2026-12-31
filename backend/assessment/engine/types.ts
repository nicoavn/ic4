import { z } from 'zod'

export const QuestionTypeSchema = z.enum([
  'single',
  'multi_select',
  'incorrect_assumption',
  'trade_off',
  'consequence',
  'ranking',
])

export type QuestionType = z.infer<typeof QuestionTypeSchema>
export type Level = 1 | 2 | 3

export type EngineQuestion = {
  id: string
  conceptGroupId: string
  subconceptId: string
  level: Level
  type: QuestionType
  optionIds: string[]
}

/** Protected — never send to client. */
export type QuestionEvaluation = {
  questionId: string
  correctOptionIds: string[]
  weights: Record<string, number>
  rankingIdeal: string[] | null
  scoringRules: Record<string, unknown>
}

export type AnswerResponse =
  | { selectedId: string }
  | { selectedIds: string[] }
  | { ranking: string[] }

export type EvaluationResult = {
  questionId: string
  type: QuestionType
  level: Level
  score: number
  passed: boolean
  engineVersion: string
}

export type SubconceptProgress = {
  asked: number
  ceiling: 0 | Level
  levelScores: { 1: number[]; 2: number[]; 3: number[] }
  pendingConfirmation:
    | {
        level: Level
        firstScore: number
        firstQuestionId: string
      }
    | null
  mastery: number
  confidence: number
  done: boolean
}

export type ProgressionState = {
  version: 2
  engineVersion: string
  mode: 'quick' | 'comprehensive' | 'custom'
  targetLevel: 'mid' | 'senior' | 'staff'
  answeredQuestionIds: string[]
  subconcepts: Record<string, SubconceptProgress>
  activeSubconceptId: string | null
  currentQuestionId: string | null
  queue: string[]
  completed: boolean
  /** Per-attempt salt so extra item pools rotate on retakes. */
  itemSeed?: string
}

export type RecBucket = 'study' | 'thin' | 'unassessed' | 'solid'

export type ConceptMeta = {
  id: string
  parentId: string | null
  kind: 'group' | 'subconcept'
  title: string
  studyPriority: number
  dependencies: string[]
  description?: string
  focus?: string
}

export type StudyRecommendation = {
  subconceptId: string
  title: string
  /** Higher urgency sorts first. */
  priority: number
  reason: string
  mastery: number
  confidence: number
  dependsOn: string[]
  bucket?: RecBucket
  ceiling?: number
  asked?: number
}

export type ResultSummary = {
  overallMastery: number
  overallConfidence: number
  byGroup: Record<string, { mastery: number; confidence: number; evidence: number }>
  bySubconcept: Record<
    string,
    { mastery: number; confidence: number; ceiling: number; asked: number; insufficientEvidence: boolean }
  >
  strengths: string[]
  weaknesses: string[]
  insufficientEvidence: string[]
  recommendations: StudyRecommendation[]
}

export const ENGINE_VERSION = '0.1.0-stage3'
export const MAX_QUESTIONS_PER_SUBCONCEPT = 6
export const PASS_THRESHOLD = 0.7
