/**
 * Assessment module entry.
 * Stage 2: session contracts + API wrappers.
 * Stage 3: adaptive engine (selection, scoring, mastery) — keep out of React.
 */

export const ASSESSMENT_ENGINE_VERSION = '0.0.0-scaffold'
export const ASSESSMENT_API_VERSION = '0.1.0-stage2'

export type AssessmentMode = 'quick' | 'comprehensive' | 'custom'
export type TargetLevel = 'mid' | 'senior' | 'staff'

export * from './types'
export * from './contracts'
export * from './api'
