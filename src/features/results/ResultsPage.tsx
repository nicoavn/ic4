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
        <p className="mt-2 text-[var(--muted)]">
          This attempt is only stored in this browser’s history (or the navigation handoff after
          finish). Complete an assessment here, or open one from History on the same device.
        </p>
        <Link className="mt-6 inline-flex h-10 items-center underline" to="/assessment">
          Start assessment
        </Link>
      </section>
    )
  }

  const thinCoverage = summary.insufficientEvidence.length > 0
  const noPassYet =
    summary.overallMastery === 0 &&
    Object.values(summary.bySubconcept).every((s) => s.ceiling === 0)

  return (
    <section className="space-y-10 pt-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Results</h1>
        <p className="mt-2 max-w-2xl text-[var(--muted)]">
          <strong className="font-medium text-[var(--foreground)]">Mastery</strong> is how much you
          demonstrated (0–1 normalized over the 20/35/45 level capacity).{' '}
          <strong className="font-medium text-[var(--foreground)]">Confidence</strong> is how
          consistent that evidence is — high confidence with low mastery means answers were
          consistently weak, not that you did well.
        </p>
        {noPassYet ? (
          <p className="mt-3 max-w-2xl text-sm text-[var(--muted)]">
            No level-1 pass yet across covered topics, so overall mastery stays at 0.0. Open the study
            guide for what to practice next.
          </p>
        ) : null}
        {thinCoverage ? (
          <p className="mt-3 max-w-2xl text-sm text-[var(--muted)]">
            Some topics have fewer than 2 answers — those are listed as insufficient evidence, not as
            weaknesses.
          </p>
        ) : (
          <p className="mt-3 max-w-2xl text-sm text-[var(--muted)]">
            Each covered subconcept had at least 2 answers, so topics are judged as strengths or
            weaknesses rather than “not enough evidence yet.”
          </p>
        )}
      </header>

      <div className="grid gap-6 sm:grid-cols-2">
        <Stat label="Overall mastery" value={summary.overallMastery.toFixed(1)} hint="0–1 display scale" />
        <Stat
          label="Overall confidence"
          value={summary.overallConfidence.toFixed(2)}
          hint="Consistency of evidence, not a grade"
        />
      </div>

      <ResultList title="Strengths" ids={summary.strengths} empty="None flagged yet." />
      <ResultList title="Weaknesses" ids={summary.weaknesses} empty="None flagged yet." />
      <ResultList
        title="Insufficient evidence"
        ids={summary.insufficientEvidence}
        empty="None — every covered subconcept had at least 2 answers."
      />

      {summary.recommendations.length > 0 ? (
        <div>
          <h2 className="text-lg font-semibold">What drove these scores</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Short weakness snapshot (up to 8). The study guide lists study-now, thin evidence, and
            unassessed topics for the target level — not AI prose.
          </p>
          <ul className="mt-3 space-y-2">
            {summary.recommendations.slice(0, 8).map((r) => (
              <li key={r.subconceptId} className="border-b border-[var(--border)]/70 py-2 text-sm">
                <span className="font-medium">{r.title}</span>
                <span className="text-[var(--muted)]"> — {r.reason}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div>
        <h2 className="text-lg font-semibold">By concept group</h2>
        <ul className="mt-3 space-y-2">
          {Object.entries(summary.byGroup).map(([id, g]) => (
            <li key={id} className="flex justify-between gap-4 border-b border-[var(--border)]/70 py-2 text-sm">
              <span>{conceptTitle(id)}</span>
              <span className="text-[var(--muted)]">
                mastery {g.mastery.toFixed(1)} · conf {g.confidence.toFixed(2)} · topics={g.evidence}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to={attemptId ? `/study-guide/${attemptId}` : '/study-guide'}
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

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">{label}</p>
      <p className="mt-1 text-4xl font-semibold tracking-tight">{value}</p>
      {hint ? <p className="mt-1 text-xs text-[var(--muted)]">{hint}</p> : null}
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
