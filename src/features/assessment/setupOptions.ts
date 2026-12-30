export type AssessmentMode = 'quick' | 'comprehensive' | 'custom'
export type TargetLevel = 'mid' | 'senior' | 'staff'

export const MODE_OPTIONS: { id: AssessmentMode; title: string; blurb: string }[] = [
  { id: 'quick', title: 'Quick', blurb: 'Six foundational subconcepts across groups — a short diagnostic.' },
  {
    id: 'comprehensive',
    title: 'Comprehensive',
    blurb: 'Full curriculum coverage (default).',
  },
  { id: 'custom', title: 'Custom', blurb: 'Pick concept groups to include.' },
]

export const LEVEL_OPTIONS: { id: TargetLevel; title: string; blurb: string }[] = [
  { id: 'mid', title: 'Mid', blurb: 'Solid fundamentals and trade-off awareness.' },
  { id: 'senior', title: 'Senior', blurb: 'Depth across systems (default).' },
  { id: 'staff', title: 'Staff', blurb: 'Cross-cutting judgment and failure modes.' },
]
