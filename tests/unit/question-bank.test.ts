import { describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

describe('question bank validator', () => {
  it('passes structural and content checks', () => {
    const out = execFileSync('npx', ['tsx', 'scripts/validate-question-bank.ts'], {
      cwd: root,
      encoding: 'utf8',
    })
    expect(out).toMatch(/OK: 210 questions/)
  })
})
