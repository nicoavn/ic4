export { ENGINE_VERSION, MAX_QUESTIONS_PER_SUBCONCEPT, PASS_THRESHOLD } from './types'
export type {
  AnswerResponse,
  ConceptMeta,
  EngineQuestion,
  EvaluationResult,
  Level,
  ProgressionState,
  QuestionEvaluation,
  QuestionType,
  ResultSummary,
  StudyRecommendation,
  SubconceptProgress,
} from './types'

export {
  evaluateAnswer,
  evaluateMultiSelect,
  evaluateRanking,
  evaluateSingle,
  evaluateWeighted,
  toSafeResult,
} from './evaluation'

export {
  capacityForCeiling,
  computeMastery,
  deriveCeiling,
  normalizeMasteryDisplay,
  raiseCeiling,
} from './mastery'

export { computeConfidence } from './confidence'

export {
  emptySubconceptProgress,
  listSubconceptIds,
  modeQueueLimit,
  selectNextForSubconcept,
  selectNextQuestion,
} from './selection'

export { buildResultSummary, deriveRecommendations, summarizeAttempt } from './recommendations'

export {
  applyScoredAnswer,
  createInitialState,
  parseAnswerResponse,
  startAttempt,
  submitAnswer,
  type SubmitAnswerOutput,
} from './progression'
