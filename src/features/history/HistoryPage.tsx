import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listAssessmentAttempts } from '@backend/assessment/api'
import { hasBackendEnv, backend } from '@/lib/backend'
import { getSessionEmail } from '@/lib/auth'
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
    <section className="space-y-8 pt-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">History</h1>
        <p className="mt-2 text-[var(--muted)]">
          Local completions stay in this browser. Server history requires Amplify auth.
        </p>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Session: {email ?? 'signed out'}
          {remoteNote ? ` · ${remoteNote}` : ''}
        </p>
      </header>

      {active && !active.state.completed ? (
        <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm">
          In progress ({active.mode} / {active.targetLevel}).{' '}
          <Link className="underline" to="/assessment/run">
            Resume
          </Link>
        </div>
      ) : null}

      {local.length === 0 ? (
        <p className="text-[var(--muted)]">No local completions yet.</p>
      ) : (
        <ul className="space-y-3">
          {local.map((h) => (
            <li key={h.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)]/70 py-3">
              <div>
                <div className="font-medium">
                  {h.mode} · {h.targetLevel}
                </div>
                <div className="text-sm text-[var(--muted)]">
                  {new Date(h.completedAt).toLocaleString()} · mastery {h.overallMastery.toFixed(1)} ·
                  conf {h.overallConfidence.toFixed(2)} · {h.scoringMode}
                </div>
              </div>
              <div className="flex gap-3 text-sm">
                <Link className="underline" to={`/results/${h.id}`}>
                  Results
                </Link>
                <Link className="underline" to="/study-guide" state={{ summary: h.summary }}>
                  Study guide
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        className="text-sm text-[var(--muted)] underline"
        onClick={() => setLocal(loadHistory())}
      >
        Refresh local list
      </button>
    </section>
  )
}
