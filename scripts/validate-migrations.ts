/**
 * Offline migration/RLS structural checks (no Docker / cloud required).
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateMigrations } from './validate-migrations-lib.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const result = validateMigrations(root)

if (result.errors.length) {
  console.error('Migration validation failed:')
  for (const e of result.errors) console.error(` - ${e}`)
  process.exit(1)
}

console.log(
  `OK: ${result.files.length} migrations, ${result.groups} groups, ${result.subconcepts} subconcepts`,
)
