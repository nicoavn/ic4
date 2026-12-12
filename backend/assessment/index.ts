/**
 * Assessment module entry.
 * Stage 2: session contracts + API wrappers.
 * Stage 3: adaptive engine under ./engine (selection, scoring, mastery, confidence, recommendations).
 */

export const ASSESSMENT_ENGINE_VERSION = '0.1.0-stage3'
export const ASSESSMENT_API_VERSION = '0.2.0-stage3'

export type AssessmentMode = 'quick' | 'comprehensive' | 'custom'
export type TargetLevel = 'mid' | 'senior' | 'staff'

export * from './types'
export * from './contracts'
export * from './api'
export * as engine from './engine'
