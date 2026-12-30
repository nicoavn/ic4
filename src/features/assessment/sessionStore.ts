import type { ProgressionState, ResultSummary } from '@backend/assessment/engine'
import type { AssessmentMode, TargetLevel } from './setupOptions'

const ACTIVE_KEY = 'sda.activeAttempt'
const HISTORY_KEY = 'sda.localHistory'
const STUDY_DONE_KEY = 'sda.studyComplete'

export type ScoringMode = 'server' | 'local-demo'

export type ActiveAttempt = {
  localId: string
  remoteAttemptId?: string | number
  mode: AssessmentMode
  targetLevel: TargetLevel
  groupFilter: string[]
  state: ProgressionState
  summary: ResultSummary | null
  lastSafeScore: { score: number; passed: boolean } | null
  scoringMode: ScoringMode
  updatedAt: string
}

export type HistoryEntry = {
  id: string
  remoteAttemptId?: string | number
  mode: AssessmentMode
  targetLevel: TargetLevel
  completedAt: string
  overallMastery: number
  overallConfidence: number
  summary: ResultSummary
  scoringMode: ScoringMode
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function loadActiveAttempt(): ActiveAttempt | null {
  return readJson<ActiveAttempt | null>(ACTIVE_KEY, null)
}

export function saveActiveAttempt(attempt: ActiveAttempt | null): void {
  if (!attempt) {
    localStorage.removeItem(ACTIVE_KEY)
    return
  }
  localStorage.setItem(ACTIVE_KEY, JSON.stringify({ ...attempt, updatedAt: new Date().toISOString() }))
}

export function loadHistory(): HistoryEntry[] {
  return readJson<HistoryEntry[]>(HISTORY_KEY, [])
}

export function findHistoryEntry(attemptId: string): HistoryEntry | undefined {
  return loadHistory().find(
    (h) => h.id === attemptId || String(h.remoteAttemptId ?? '') === attemptId,
  )
}

export function pushHistory(entry: HistoryEntry): void {
  const next = [entry, ...loadHistory().filter((h) => h.id !== entry.id)].slice(0, 40)
  localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
}

function doneKey(attemptId: string, subconceptId: string): string {
  return `${attemptId}::${subconceptId}`
}

export function loadStudyComplete(): Record<string, boolean> {
  return readJson<Record<string, boolean>>(STUDY_DONE_KEY, {})
}

export function isStudyComplete(attemptId: string, subconceptId: string): boolean {
  const cur = loadStudyComplete()
  return Boolean(cur[doneKey(attemptId, subconceptId)])
}

export function toggleStudyComplete(attemptId: string, subconceptId: string): Record<string, boolean> {
  const cur = loadStudyComplete()
  const key = doneKey(attemptId, subconceptId)
  const next = { ...cur, [key]: !cur[key] }
  localStorage.setItem(STUDY_DONE_KEY, JSON.stringify(next))
  return next
}
