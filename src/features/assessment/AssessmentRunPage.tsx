import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { AnswerResponse } from '@backend/assessment/engine'
import { conceptTitle } from '@/data/concepts'
import { getPublicQuestion } from '@/data/publicQuestions'
import { Button } from '@/components/ui/button'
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

  return (
    <section className="mx-auto max-w-3xl space-y-6 pt-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
            {attempt.mode} · {attempt.targetLevel} ·{' '}
            {attempt.scoringMode === 'local-demo' ? 'local demo (not authoritative)' : 'server scoring'}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            {attempt.state.activeSubconceptId
              ? conceptTitle(attempt.state.activeSubconceptId)
              : 'Assessment'}
          </h1>
        </div>
        <div className="flex gap-2">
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

      <div className="space-y-2">
        <div
          className="h-2 overflow-hidden rounded-full bg-[var(--track)]"
          role="progressbar"
          aria-label="Topics completed"
          aria-valuemin={0}
          aria-valuemax={Math.max(progress.topicsTotal, 1)}
          aria-valuenow={progress.topicsCompleted}
          aria-valuetext={progress.caption}
        >
          <div
            className="h-full bg-[var(--accent)] transition-all duration-500"
            style={{ width: `${progress.percent}%` }}
          />
        </div>
        <p className="text-sm text-[var(--muted)]">{progress.caption}</p>
      </div>

      {attempt.lastSafeScore ? (
        <p className="text-sm text-[var(--muted)]" aria-live="polite">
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

      {question ? (
        <QuestionPanel
          key={panelKey}
          question={question}
          attemptId={attempt.localId}
          onSubmit={onSubmit}
          disabled={busy}
        />
      ) : (
        <p className="text-[var(--muted)]">No question selected. Attempt may be complete.</p>
      )}

      {error ? <p className="text-sm text-red-700">{error}</p> : null}

      <p className="text-sm text-[var(--muted)]">
        Progress is saved locally. With a backend, state also syncs to your account.{' '}
        <Link className="underline" to="/history">
          History
        </Link>
      </p>
    </section>
  )
}
