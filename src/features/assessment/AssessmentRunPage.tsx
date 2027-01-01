import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { AnswerResponse } from '@backend/assessment/engine'
import { conceptTitle } from '@/data/concepts'
import { getPublicQuestion } from '@/data/publicQuestions'
import { Button } from '@/components/ui/button'
import { MetaLabel } from '@/components/MetaLabel'
import { cn } from '@/lib/utils'
import { QuestionPanel } from './QuestionPanel'
import { submitCurrentAnswer } from './orchestrate'
import { runProgress } from './runProgress'
import { loadActiveAttempt, saveActiveAttempt, type ActiveAttempt } from './sessionStore'

export function AssessmentRunPage() {
  const navigate = useNavigate()
  const [attempt, setAttempt] = useState<ActiveAttempt | null>(() => loadActiveAttempt())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [panelKey, setPanelKey] = useState(0)

  useEffect(() => {
    if (!attempt) navigate('/assessment', { replace: true })
  }, [attempt, navigate])

  const question = useMemo(() => {
    const id = attempt?.state.currentQuestionId
    return id ? getPublicQuestion(id) : undefined
  }, [attempt])

  const progress = attempt ? runProgress(attempt.state) : null

  async function onSubmit(response: AnswerResponse) {
    if (!attempt) return
    setBusy(true)
    setError(null)
    try {
      const next = await submitCurrentAnswer(attempt, response)
      if (next.state.completed) {
        navigate(`/results/${next.localId}`, { replace: true, state: { summary: next.summary } })
        return
      }
      setAttempt(next)
      setPanelKey((k) => k + 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Submit failed')
    } finally {
      setBusy(false)
    }
  }

  if (!attempt || !progress) return null

  const scoringCopy =
    attempt.scoringMode === 'local-demo' ? 'local demo (not authoritative)' : 'server scoring'

  return (
    <section className="flex flex-col gap-gutter-lg">
      <header className="border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-lg lg:px-gutter-lg">
        <div className="flex flex-col gap-gutter-md lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <MetaLabel className="text-primary">[{attempt.mode}]</MetaLabel>
              <MetaLabel>[{attempt.targetLevel}]</MetaLabel>
              <MetaLabel>[{scoringCopy}]</MetaLabel>
            </div>
            <h1 className="font-display text-headline-lg-mobile text-primary md:text-headline-lg">
              {attempt.state.activeSubconceptId
                ? conceptTitle(attempt.state.activeSubconceptId)
                : 'Assessment'}
            </h1>
          </div>
          <div className="flex flex-wrap gap-gutter-sm">
            <Button
              variant="outline"
              onClick={() => {
                if (attempt) saveActiveAttempt(attempt)
                navigate('/assessment')
              }}
            >
              Exit
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                saveActiveAttempt(null)
                navigate('/assessment')
              }}
            >
              Discard
            </Button>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-0 border border-outline-variant lg:grid-cols-12">
        <aside className="border-b border-outline-variant bg-surface p-gutter-md lg:col-span-4 lg:border-b-0 lg:border-r lg:p-gutter-lg">
          <div className="mb-gutter-md flex items-center justify-between border-b border-dashed border-outline-variant pb-gutter-sm">
            <MetaLabel>[Topic queue]</MetaLabel>
            <MetaLabel className="text-primary tabular-nums">
              [{progress.topicsCompleted} / {progress.topicsTotal}]
            </MetaLabel>
          </div>
          <ol className="flex gap-gutter-sm overflow-x-auto lg:flex-col lg:overflow-visible" aria-label="Assessment topics">
            {attempt.state.queue.map((id) => {
              const done = Boolean(attempt.state.subconcepts[id]?.done)
              const active = attempt.state.activeSubconceptId === id
              return (
                <li
                  key={id}
                  className={cn(
                    'min-w-48 shrink-0 rounded-sm border p-gutter-md lg:min-w-0',
                    active
                      ? 'border-primary bg-secondary-container'
                      : 'border-outline-variant bg-surface-container-lowest',
                  )}
                >
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <h2
                      className={cn(
                        'font-title text-title-md',
                        active ? 'text-on-secondary-container' : 'text-on-surface',
                      )}
                    >
                      {conceptTitle(id)}
                    </h2>
                    <MetaLabel className={active ? 'text-primary' : undefined}>
                      {done ? '[Done]' : active ? '[Active]' : '[Queued]'}
                    </MetaLabel>
                  </div>
                </li>
              )
            })}
          </ol>
        </aside>

        <div className="flex flex-col gap-gutter-lg bg-surface p-gutter-md lg:col-span-8 lg:p-gutter-lg">
          <div className="flex flex-col gap-gutter-sm">
            <div
              className="h-2 overflow-hidden rounded-sm bg-surface-container"
              role="progressbar"
              aria-label="Topics completed"
              aria-valuemin={0}
              aria-valuemax={Math.max(progress.topicsTotal, 1)}
              aria-valuenow={progress.topicsCompleted}
              aria-valuetext={progress.caption}
            >
              <div
                className="h-full bg-primary transition-all duration-200 ease-out"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
            <p className="font-body text-body-md text-on-surface-variant">{progress.caption}</p>
          </div>

          {attempt.lastSafeScore ? (
            <p className="font-body text-body-md text-on-surface-variant" aria-live="polite">
              {attempt.scoringMode === 'server' ? (
                <>
                  Last answer scored {attempt.lastSafeScore.score.toFixed(2)}
                  {attempt.lastSafeScore.passed
                    ? ' — at or above the 0.70 pass mark.'
                    : ' — below the 0.70 pass mark for this question.'}{' '}
                  Next question is ready.
                </>
              ) : (
                <>Last answer recorded with a demo score (not authoritative). Next question is ready.</>
              )}
            </p>
          ) : null}

          <article className="rounded-sm border border-outline-variant bg-surface-container-lowest p-gutter-lg">
            {question ? (
              <QuestionPanel
                key={panelKey}
                question={question}
                attemptId={attempt.localId}
                onSubmit={onSubmit}
                disabled={busy}
              />
            ) : (
              <p className="text-on-surface-variant">No question selected. Attempt may be complete.</p>
            )}
          </article>

          {error ? <p className="font-body text-body-md text-error">{error}</p> : null}

          <p className="font-body text-body-md text-on-surface-variant">
            Progress is saved locally. With a backend, state also syncs to your account.{' '}
            <Link className="underline" to="/history">
              History
            </Link>
          </p>
        </div>
      </div>
    </section>
  )
}
