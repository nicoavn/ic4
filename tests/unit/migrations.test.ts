import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateMigrations } from '../../scripts/validate-migrations-lib'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

describe('migration validation', () => {
  it('passes structural RLS and RPC checks offline', () => {
    const result = validateMigrations(root)
    expect(result.errors).toEqual([])
    expect(result.files.length).toBeGreaterThanOrEqual(2)
    expect(result.groups).toBeGreaterThanOrEqual(14)
    expect(result.subconcepts).toBeGreaterThanOrEqual(42)
  })

  it('keeps question_evaluation in private schema without client grants', () => {
    const result = validateMigrations(root)
    expect(result.errors.filter((e) => e.includes('question_evaluation'))).toEqual([])
  })
})
