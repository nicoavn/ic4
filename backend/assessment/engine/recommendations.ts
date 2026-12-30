import type {
  ConceptMeta,
  ProgressionState,
  RecBucket,
  ResultSummary,
  StudyRecommendation,
} from './types'
import { capacityForCeiling, normalizeMasteryDisplay } from './mastery'

const INSUFFICIENT_ASKED = 2

export function targetCeiling(targetLevel: ProgressionState['targetLevel']): 2 | 3 {
  return targetLevel === 'staff' ? 3 : 2
}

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
    recommendations: deriveRecommendations(concepts, bySubconcept, state.targetLevel),
  }
}

function urgency(
  meta: ConceptMeta,
  mastery: number,
  ceiling: number,
  need: number,
  bucket: RecBucket,
): number {
  const masteryGap = Math.round((1 - Math.min(mastery, 45) / 45) * 40)
  const ceilingGap = Math.max(0, need - ceiling) * 8
  const foundational = Math.max(0, 20 - Math.min(meta.studyPriority, 20))
  const bucketBoost = bucket === 'study' ? 20 : bucket === 'thin' ? 8 : bucket === 'unassessed' ? 4 : 0
  return masteryGap + ceilingGap + foundational + bucketBoost
}

export function deriveRecommendations(
  concepts: ConceptMeta[],
  bySubconcept: ResultSummary['bySubconcept'],
  targetLevel: ProgressionState['targetLevel'] = 'senior',
): StudyRecommendation[] {
  const need = targetCeiling(targetLevel)
  const recs: StudyRecommendation[] = []

  for (const meta of concepts) {
    if (meta.kind !== 'subconcept') continue
    const stats = bySubconcept[meta.id]
    let bucket: RecBucket
    let reason = ''
    let mastery = 0
    let confidence = 0
    let ceiling = 0
    let asked = 0

    if (!stats) {
      bucket = 'unassessed'
      reason = 'Not assessed in this attempt — include it in a later run or study it directly.'
    } else {
      mastery = stats.mastery
      confidence = stats.confidence
      ceiling = stats.ceiling
      asked = stats.asked
      if (stats.insufficientEvidence) {
        bucket = 'thin'
        reason = 'Insufficient evidence — revisit after more practice questions.'
      } else if (stats.ceiling === 0) {
        bucket = 'study'
        reason = 'No demonstrated pass at level 1 yet.'
      } else if (stats.mastery < 20) {
        bucket = 'study'
        reason = 'Low mastery relative to 20/35/45 capacity.'
      } else if (stats.confidence < 0.45) {
        bucket = 'study'
        reason = 'Mastery signals are inconsistent (low confidence).'
      } else if (stats.ceiling < need) {
        bucket = 'study'
        reason =
          need >= 3
            ? 'Target is Staff — deepen through level 3 after a solid level 2.'
            : 'Knowledge ceiling stopped at level 1 — deepen with level 2 topics.'
      } else {
        bucket = 'solid'
        reason = 'Evidence meets the target for this attempt.'
      }
    }

    recs.push({
      subconceptId: meta.id,
      title: meta.title,
      priority: urgency(meta, mastery, ceiling, need, bucket),
      reason,
      mastery,
      confidence,
      dependsOn: meta.dependencies,
      bucket,
      ceiling,
      asked,
    })
  }

  const bucketRank: Record<RecBucket, number> = { study: 0, thin: 1, unassessed: 2, solid: 3 }
  recs.sort((a, b) => {
    const ba = bucketRank[a.bucket ?? 'study']
    const bb = bucketRank[b.bucket ?? 'study']
    if (ba !== bb) return ba - bb
    if (a.mastery !== b.mastery) return a.mastery - b.mastery
    const depBias = a.dependsOn.length - b.dependsOn.length
    if (depBias !== 0) return depBias
    return b.priority - a.priority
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
