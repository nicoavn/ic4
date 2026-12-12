import { Link, useLocation, useParams } from 'react-router-dom'
import type { ResultSummary } from '@backend/assessment/engine'
import { conceptTitle } from '@/data/concepts'
import { loadHistory } from '@/features/assessment/sessionStore'

export function ResultsPage() {
  const { attemptId } = useParams()
  const location = useLocation()
  const fromState = (location.state as { summary?: ResultSummary } | null)?.summary
  const fromHistory = loadHistory().find((h) => h.id === attemptId)
  const summary = fromState ?? fromHistory?.summary

  if (!summary) {
    return (
      <section className="pt-10">
        <h1 className="text-2xl font-semibold">Results unavailable</h1>
        <p className="mt-2 text-[var(--muted)]">Complete an assessment or open one from history.</p>
        <Link className="mt-6 inline-flex h-10 items-center underline" to="/assessment">
          Start assessment
        </Link>
      </section>
    )
  }

  return (
    <section className="space-y-10 pt-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Results</h1>
        <p className="mt-2 text-[var(--muted)]">
          Mastery and confidence are separate. Insufficient evidence is called out when coverage is thin.
        </p>
      </header>

      <div className="grid gap-6 sm:grid-cols-2">
        <Stat label="Overall mastery" value={summary.overallMastery.toFixed(1)} />
        <Stat label="Overall confidence" value={summary.overallConfidence.toFixed(2)} />
      </div>

      <ResultList title="Strengths" ids={summary.strengths} empty="None flagged yet." />
      <ResultList title="Weaknesses" ids={summary.weaknesses} empty="None flagged yet." />
      <ResultList
        title="Insufficient evidence"
        ids={summary.insufficientEvidence}
        empty="Enough answers for covered topics."
      />

      <div>
        <h2 className="text-lg font-semibold">By concept group</h2>
        <ul className="mt-3 space-y-2">
          {Object.entries(summary.byGroup).map(([id, g]) => (
            <li key={id} className="flex justify-between gap-4 border-b border-[var(--border)]/70 py-2 text-sm">
              <span>{conceptTitle(id)}</span>
              <span className="text-[var(--muted)]">
                mastery {g.mastery.toFixed(1)} · conf {g.confidence.toFixed(2)} · n={g.evidence}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/study-guide"
          state={{ summary }}
          className="inline-flex h-10 items-center rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-foreground)]"
        >
          Open study guide
        </Link>
        <Link
          to="/assessment"
          className="inline-flex h-10 items-center rounded-md border border-[var(--border)] px-4 text-sm font-medium"
        >
          New assessment
        </Link>
      </div>
    </section>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">{label}</p>
      <p className="mt-1 text-4xl font-semibold tracking-tight">{value}</p>
    </div>
  )
}

function ResultList({ title, ids, empty }: { title: string; ids: string[]; empty: string }) {
  return (
    <div>
      <h2 className="text-lg font-semibold">{title}</h2>
      {ids.length === 0 ? (
        <p className="mt-2 text-sm text-[var(--muted)]">{empty}</p>
      ) : (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {ids.map((id) => (
            <li key={id}>{conceptTitle(id)}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
