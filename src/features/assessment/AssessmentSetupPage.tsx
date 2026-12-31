import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CONCEPT_GROUPS } from '@/data/concepts'
import { hasBackendEnv } from '@/lib/backend'
import { Button } from '@/components/ui/button'
import { MetaLabel } from '@/components/MetaLabel'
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
    <section className="flex max-w-4xl flex-col gap-section">
      <header className="flex flex-col gap-gutter-sm">
        <MetaLabel className="text-primary">[Assessment setup]</MetaLabel>
        <h1 className="font-display text-headline-lg-mobile text-primary md:text-headline-lg">
          Assessment setup
        </h1>
        <p className="max-w-2xl font-body text-body-md text-on-surface-variant">
          Defaults: Comprehensive · Senior. Scoring uses the Amplify backend when available; otherwise a
          local demo scorer that ignores answer keys and is not authoritative.
        </p>
        <p className="font-body text-body-md text-on-surface-variant">
          Backend: {hasBackendEnv() ? 'configured' : 'not detected — local demo mode'}
        </p>
      </header>

      {existing && !existing.state.completed ? (
        <div className="flex flex-wrap items-center gap-gutter-md rounded-sm border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-md">
          <p className="flex-1 font-body text-body-md">You have an in-progress attempt.</p>
          <Button variant="outline" onClick={() => navigate('/assessment/run')}>
            Resume
          </Button>
        </div>
      ) : null}

      <fieldset>
        <legend className="mb-gutter-md font-mono text-mono-sm uppercase text-on-surface-variant">
          [Mode]
        </legend>
        <div className="grid gap-gutter-md sm:grid-cols-3">
          {MODE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMode(opt.id)}
              className={cn(
                'rounded-sm border p-gutter-md text-left transition-colors duration-100 ease-out',
                mode === opt.id
                  ? 'border-primary bg-secondary-container'
                  : 'border-outline-variant bg-surface-container-lowest hover:border-primary hover:bg-surface-container-low',
              )}
            >
              <div className="font-title text-title-md">{opt.title}</div>
              <div className="mt-gutter-xs font-body text-body-md text-on-surface-variant">{opt.blurb}</div>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-gutter-md font-mono text-mono-sm uppercase text-on-surface-variant">
          [Target level]
        </legend>
        <div className="grid gap-gutter-md sm:grid-cols-3">
          {LEVEL_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTargetLevel(opt.id)}
              className={cn(
                'rounded-sm border p-gutter-md text-left transition-colors duration-100 ease-out',
                targetLevel === opt.id
                  ? 'border-primary bg-secondary-container'
                  : 'border-outline-variant bg-surface-container-lowest hover:border-primary hover:bg-surface-container-low',
              )}
            >
              <div className="font-title text-title-md">{opt.title}</div>
              <div className="mt-gutter-xs font-body text-body-md text-on-surface-variant">{opt.blurb}</div>
            </button>
          ))}
        </div>
      </fieldset>

      {mode === 'custom' ? (
        <fieldset>
          <legend className="mb-gutter-md font-mono text-mono-sm uppercase text-on-surface-variant">
            [Concept groups]
          </legend>
          <div className="grid gap-gutter-sm sm:grid-cols-2">
            {CONCEPT_GROUPS.map((g) => {
              const on = groups.includes(g.id)
              return (
                <label
                  key={g.id}
                  className={cn(
                    'flex cursor-pointer items-center gap-gutter-sm rounded-sm border px-gutter-md py-gutter-sm font-body text-body-md',
                    on
                      ? 'border-primary bg-secondary-container'
                      : 'border-outline-variant bg-surface-container-lowest',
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

      {error ? <p className="font-body text-body-md text-error">{error}</p> : null}

      <Button size="lg" onClick={start} disabled={busy}>
        {busy ? 'Starting…' : 'Begin assessment'}
      </Button>
    </section>
  )
}
