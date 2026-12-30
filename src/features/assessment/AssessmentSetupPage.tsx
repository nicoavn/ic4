import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CONCEPT_GROUPS } from '@/data/concepts'
import { hasBackendEnv } from '@/lib/backend'
import { Button } from '@/components/ui/button'
import { beginAttempt } from './orchestrate'
import { loadActiveAttempt } from './sessionStore'
import { LEVEL_OPTIONS, MODE_OPTIONS, type AssessmentMode, type TargetLevel } from './setupOptions'
import { cn } from '@/lib/utils'

export function AssessmentSetupPage() {
  const navigate = useNavigate()
  const existing = loadActiveAttempt()
  const [mode, setMode] = useState<AssessmentMode>('comprehensive')
  const [targetLevel, setTargetLevel] = useState<TargetLevel>('senior')
  const [groups, setGroups] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function start() {
    setBusy(true)
    setError(null)
    try {
      if (mode === 'custom' && groups.length === 0) {
        setError('Pick at least one concept group for custom mode.')
        return
      }
      await beginAttempt({ mode, targetLevel, groupFilter: groups })
      navigate('/assessment/run')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start assessment')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="max-w-3xl space-y-10 pt-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Assessment setup</h1>
        <p className="mt-2 text-[var(--muted)]">
          Defaults: Comprehensive · Senior. Scoring uses the Amplify backend when available; otherwise a
          local demo scorer that ignores answer keys and is not authoritative.
        </p>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Backend: {hasBackendEnv() ? 'configured' : 'not detected — local demo mode'}
        </p>
      </header>

      {existing && !existing.state.completed ? (
        <div className="flex flex-wrap items-center gap-3 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
          <p className="flex-1 text-sm">You have an in-progress attempt.</p>
          <Button variant="outline" onClick={() => navigate('/assessment/run')}>
            Resume
          </Button>
        </div>
      ) : null}

      <fieldset>
        <legend className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
          Mode
        </legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {MODE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMode(opt.id)}
              className={cn(
                'rounded-md border px-4 py-3 text-left',
                mode === opt.id ? 'border-[var(--accent)] bg-[var(--accent)]/10' : 'border-[var(--border)] bg-[var(--surface)]',
              )}
            >
              <div className="font-semibold">{opt.title}</div>
              <div className="mt-1 text-sm text-[var(--muted)]">{opt.blurb}</div>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
          Target level
        </legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {LEVEL_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTargetLevel(opt.id)}
              className={cn(
                'rounded-md border px-4 py-3 text-left',
                targetLevel === opt.id
                  ? 'border-[var(--accent)] bg-[var(--accent)]/10'
                  : 'border-[var(--border)] bg-[var(--surface)]',
              )}
            >
              <div className="font-semibold">{opt.title}</div>
              <div className="mt-1 text-sm text-[var(--muted)]">{opt.blurb}</div>
            </button>
          ))}
        </div>
      </fieldset>

      {mode === 'custom' ? (
        <fieldset>
          <legend className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
            Concept groups
          </legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {CONCEPT_GROUPS.map((g) => {
              const on = groups.includes(g.id)
              return (
                <label
                  key={g.id}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm',
                    on ? 'border-[var(--accent)] bg-[var(--accent)]/10' : 'border-[var(--border)] bg-[var(--surface)]',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() =>
                      setGroups((prev) => (on ? prev.filter((x) => x !== g.id) : [...prev, g.id]))
                    }
                  />
                  {g.title}
                </label>
              )
            })}
          </div>
        </fieldset>
      ) : null}

      {error ? <p className="text-sm text-red-700">{error}</p> : null}

      <Button size="lg" onClick={start} disabled={busy}>
        {busy ? 'Starting…' : 'Begin assessment'}
      </Button>
    </section>
  )
}
