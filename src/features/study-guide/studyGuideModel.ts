import type { ResultSummary, StudyRecommendation } from '@backend/assessment/engine'
import { CONCEPTS, conceptTitle } from '@/data/concepts'
import { getStudyNote } from '@/data/studyNotes'
import type { HistoryEntry } from '@/features/assessment/sessionStore'

export type GuideMeta = {
  attemptId: string
  completedAt?: string
  mode?: string
  targetLevel?: string
  scoringMode?: string
}

export function recsByBucket(summary: ResultSummary) {
  const recs = summary.recommendations ?? []
  const hasBuckets = recs.some((r) => r.bucket)
  if (hasBuckets) {
    return {
      study: recs.filter((r) => r.bucket === 'study'),
      thin: recs.filter((r) => r.bucket === 'thin'),
      unassessed: recs.filter((r) => r.bucket === 'unassessed'),
      solid: recs.filter((r) => r.bucket === 'solid'),
    }
  }
  return {
    study: recs,
    thin: [],
    unassessed: [],
    solid: [],
  }
}

export function exportStudyGuideMarkdown(input: {
  summary: ResultSummary
  meta: GuideMeta
  done: Record<string, boolean>
}): string {
  const { summary, meta, done } = input
  const sections = recsByBucket(summary)
  const lines = [
    '# Study guide',
    '',
    `Attempt: ${meta.attemptId}`,
    meta.completedAt ? `Completed: ${meta.completedAt}` : '',
    meta.mode ? `Mode: ${meta.mode}` : '',
    meta.targetLevel ? `Target: ${meta.targetLevel}` : '',
    meta.scoringMode ? `Scoring: ${meta.scoringMode}` : '',
    `Overall mastery: ${summary.overallMastery.toFixed(3)} (0–1 normalized)`,
    `Overall confidence: ${summary.overallConfidence.toFixed(2)} (0–1 consistency)`,
    '',
    'Urgency is higher when a topic should be studied sooner. Weaker mastery sorts first.',
    '',
  ].filter((line, i, arr) => line !== '' || arr[i - 1] !== '')

  const writeSection = (title: string, rows: StudyRecommendation[]) => {
    lines.push(`## ${title}`, '')
    if (!rows.length) {
      lines.push('_None._', '')
      return
    }
    for (const r of rows) {
      const checked = done[`${meta.attemptId}::${r.subconceptId}`] ? 'x' : ' '
      lines.push(
        `- [${checked}] **${r.title}** (urgency ${r.priority}) — ${r.reason}`,
        `  - Mastery ${r.mastery.toFixed(1)} / 45 · confidence ${r.confidence.toFixed(2)} · ceiling ${r.ceiling ?? '—'}`,
      )
      const note = getStudyNote(r.subconceptId)
      if (note) {
        lines.push(`  - What: ${note.what}`)
        lines.push(`  - Why: ${note.why}`)
        lines.push(`  - L1: ${note.good.l1}`)
        lines.push(`  - L2: ${note.good.l2}`)
        lines.push(`  - L3: ${note.good.l3}`)
        if (note.wrongTurns.length) lines.push(`  - Wrong turns: ${note.wrongTurns.join('; ')}`)
      }
      const deps = r.dependsOn.length ? r.dependsOn.map(conceptTitle).join(', ') : 'None listed'
      lines.push(`  - Depends on: ${deps}`)
      if (note?.practice.length) {
        for (const p of note.practice) {
          lines.push(`  - Practice: ${p.prompt}`)
        }
      }
      lines.push('')
    }
  }

  writeSection('Study now', sections.study)
  writeSection('Thin evidence', sections.thin)
  writeSection('Not assessed', sections.unassessed)
  writeSection('Already solid', sections.solid)
  return lines.join('\n')
}

export function metaFromHistory(entry: HistoryEntry): GuideMeta {
  return {
    attemptId: entry.id,
    completedAt: entry.completedAt,
    mode: entry.mode,
    targetLevel: entry.targetLevel,
    scoringMode: entry.scoringMode,
  }
}

export function conceptDescription(id: string): string | undefined {
  return CONCEPTS.find((c) => c.id === id)?.description
}
