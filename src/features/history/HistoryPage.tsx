import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listAssessmentAttempts } from '@backend/assessment/api'
import { hasBackendEnv, backend } from '@/lib/backend'
import { getSessionEmail } from '@/lib/auth'
import { MetaLabel } from '@/components/MetaLabel'
import { loadActiveAttempt, loadHistory, type HistoryEntry } from '@/features/assessment/sessionStore'

export function HistoryPage() {
  const [local, setLocal] = useState<HistoryEntry[]>(() => loadHistory())
  const [email, setEmail] = useState<string | null>(null)
  const [remoteNote, setRemoteNote] = useState<string | null>(null)
  const active = loadActiveAttempt()

  useEffect(() => {
    void getSessionEmail().then(setEmail).catch(() => setEmail(null))
    if (!hasBackendEnv()) return
    void listAssessmentAttempts(backend())
      .then((rows) => setRemoteNote(`${rows.length} attempt(s) on server`))
      .catch(() => setRemoteNote('Could not load server history (sign in?)'))
  }, [])

  return (
    <section className="flex flex-col gap-section">
      <header className="flex flex-col gap-gutter-sm">
        <MetaLabel className="text-primary">[History]</MetaLabel>
        <h1 className="font-display text-headline-lg-mobile text-primary md:text-headline-lg">History</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Local completions stay in this browser. Server history requires Amplify auth.
        </p>
        <p className="font-body text-body-md text-on-surface-variant">
          Session: {email ?? 'signed out'}
          {remoteNote ? ` · ${remoteNote}` : ''}
        </p>
      </header>

      {active && !active.state.completed ? (
        <div className="rounded-sm border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-md font-body text-body-md">
          In progress ({active.mode} / {active.targetLevel}).{' '}
          <Link className="underline" to="/assessment/run">
            Resume
          </Link>
        </div>
      ) : null}

      {local.length === 0 ? (
        <p className="font-body text-body-md text-on-surface-variant">No local completions yet.</p>
      ) : (
        <ul className="flex flex-col gap-gutter-sm">
          {local.map((h) => (
            <li
              key={h.id}
              className="flex flex-wrap items-center justify-between gap-gutter-md rounded-sm border border-outline-variant bg-surface-container-lowest p-gutter-md"
            >
              <div>
                <div className="font-title text-title-md">
                  {h.mode} · {h.targetLevel}
                </div>
                <div className="font-body text-body-md text-on-surface-variant">
                  {new Date(h.completedAt).toLocaleString()} · mastery {h.overallMastery.toFixed(1)} ·
                  conf {h.overallConfidence.toFixed(2)} · {h.scoringMode}
                </div>
              </div>
              <div className="flex gap-gutter-md font-body text-body-md">
                <Link className="underline" to={`/results/${h.id}`}>
                  Results
                </Link>
                <Link className="underline" to={`/study-guide/${h.id}`}>
                  Study guide
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        className="self-start font-body text-body-md text-on-surface-variant underline"
        onClick={() => setLocal(loadHistory())}
      >
        Refresh local list
      </button>
    </section>
  )
}
