import type {
  ConceptMeta,
  ProgressionState,
  ResultSummary,
  StudyRecommendation,
} from './types'
import { capacityForCeiling, normalizeMasteryDisplay } from './mastery'

const INSUFFICIENT_ASKED = 2

export function buildResultSummary(
  state: ProgressionState,
  concepts: ConceptMeta[],
): ResultSummary {
  const byId = new Map(concepts.map((c) => [c.id, c]))
  const bySubconcept: ResultSummary['bySubconcept'] = {}
  const byGroup: ResultSummary['byGroup'] = {}

  let masterySum = 0
  let confidenceSum = 0
  let n = 0

  for (const [subId, progress] of Object.entries(state.subconcepts)) {
    const capacity = capacityForCeiling(progress.ceiling)
    const normalized = normalizeMasteryDisplay(progress.mastery, progress.ceiling)
    const insufficientEvidence = progress.asked < INSUFFICIENT_ASKED
    bySubconcept[subId] = {
      mastery: progress.mastery,
      confidence: progress.confidence,
      ceiling: progress.ceiling,
      asked: progress.asked,
      insufficientEvidence,
    }

    const meta = byId.get(subId)
    const groupId = meta?.parentId ?? 'unknown'
    const group = byGroup[groupId] ?? { mastery: 0, confidence: 0, evidence: 0 }
    group.mastery += capacity === 0 ? 0 : normalized
    group.confidence += progress.confidence
    group.evidence += 1
    byGroup[groupId] = group

    masterySum += capacity === 0 ? 0 : normalized
    confidenceSum += progress.confidence
    n += 1
  }

  for (const group of Object.values(byGroup)) {
    if (group.evidence > 0) {
      group.mastery = Math.round((group.mastery / group.evidence) * 1000) / 1000
      group.confidence = Math.round((group.confidence / group.evidence) * 1000) / 1000
    }
  }

  const strengths = Object.entries(bySubconcept)
    .filter(([, v]) => !v.insufficientEvidence && v.mastery >= 28 && v.confidence >= 0.55)
    .sort((a, b) => b[1].mastery - a[1].mastery)
    .slice(0, 5)
    .map(([id]) => id)

  const weaknesses = Object.entries(bySubconcept)
    .filter(([, v]) => !v.insufficientEvidence && (v.mastery < 20 || v.ceiling <= 1))
    .sort((a, b) => a[1].mastery - b[1].mastery)
    .slice(0, 8)
    .map(([id]) => id)

  const insufficientEvidence = Object.entries(bySubconcept)
    .filter(([, v]) => v.insufficientEvidence)
    .map(([id]) => id)

  return {
    overallMastery: n === 0 ? 0 : Math.round((masterySum / n) * 1000) / 1000,
    overallConfidence: n === 0 ? 0 : Math.round((confidenceSum / n) * 1000) / 1000,
    byGroup,
    bySubconcept,
    strengths,
    weaknesses,
    insufficientEvidence,
    recommendations: deriveRecommendations(concepts, bySubconcept),
  }
}

export function deriveRecommendations(
  concepts: ConceptMeta[],
  bySubconcept: ResultSummary['bySubconcept'],
): StudyRecommendation[] {
  const byId = new Map(concepts.map((c) => [c.id, c]))
  const recs: StudyRecommendation[] = []

  for (const [subId, stats] of Object.entries(bySubconcept)) {
    const meta = byId.get(subId)
    if (!meta || meta.kind !== 'subconcept') continue

    let reason = ''
    if (stats.insufficientEvidence) {
      reason = 'Insufficient evidence — revisit after more practice questions.'
    } else if (stats.ceiling === 0) {
      reason = 'No demonstrated pass at level 1 yet.'
    } else if (stats.mastery < 20) {
      reason = 'Low mastery relative to 20/35/45 capacity.'
    } else if (stats.confidence < 0.45) {
      reason = 'Mastery signals are inconsistent (low confidence).'
    } else if (stats.ceiling < 2) {
      reason = 'Knowledge ceiling stopped at level 1 — deepen with level 2 topics.'
    } else {
      continue
    }

    const priority =
      meta.studyPriority +
      Math.round((1 - Math.min(stats.mastery, 45) / 45) * 40) +
      (stats.insufficientEvidence ? 10 : 0)

    recs.push({
      subconceptId: subId,
      title: meta.title,
      priority,
      reason,
      mastery: stats.mastery,
      confidence: stats.confidence,
      dependsOn: meta.dependencies,
    })
  }

  recs.sort((a, b) => {
    const depBias = a.dependsOn.length - b.dependsOn.length
    if (depBias !== 0) return depBias
    return a.priority - b.priority
  })

  return recs
}

/** Unused helper kept for call-site clarity in progression. */
export function summarizeAttempt(
  state: ProgressionState,
  concepts: ConceptMeta[],
): ResultSummary {
  return buildResultSummary(state, concepts)
}
