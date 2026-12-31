import { Link, useLocation, useParams } from 'react-router-dom'
import type { ResultSummary } from '@backend/assessment/engine'
import { conceptTitle } from '@/data/concepts'
import { loadHistory } from '@/features/assessment/sessionStore'
import { MetaLabel } from '@/components/MetaLabel'

export function ResultsPage() {
  const { attemptId } = useParams()
  const location = useLocation()
  const fromState = (location.state as { summary?: ResultSummary } | null)?.summary
  const fromHistory = loadHistory().find((h) => h.id === attemptId)
  const summary = fromState ?? fromHistory?.summary

  if (!summary) {
    return (
      <section className="pt-gutter-md">
        <h1 className="font-display text-headline-lg-mobile text-primary md:text-headline-lg">
          Results unavailable
        </h1>
        <p className="mt-gutter-sm font-body text-body-md text-on-surface-variant">
          This attempt is only stored in this browser’s history (or the navigation handoff after
          finish). Complete an assessment here, or open one from History on the same device.
        </p>
        <Link className="mt-gutter-lg inline-flex font-label text-label-lg text-primary underline" to="/assessment">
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
    <section className="flex flex-col gap-section">
      <header className="flex flex-col gap-gutter-sm">
        <MetaLabel className="text-primary">[Results]</MetaLabel>
        <h1 className="font-display text-headline-lg-mobile text-primary md:text-headline-lg">Results</h1>
        <p className="max-w-2xl font-body text-body-md text-on-surface-variant">
          <strong className="font-medium text-on-surface">Mastery</strong> is how much you
          demonstrated (0–1 normalized over the 20/35/45 level capacity).{' '}
          <strong className="font-medium text-on-surface">Confidence</strong> is how
          consistent that evidence is — high confidence with low mastery means answers were
          consistently weak, not that you did well.
        </p>
        {noPassYet ? (
          <p className="max-w-2xl font-body text-body-md text-on-surface-variant">
            No level-1 pass yet across covered topics, so overall mastery stays at 0.0. Open the study
            guide for what to practice next.
          </p>
        ) : null}
        {thinCoverage ? (
          <p className="max-w-2xl font-body text-body-md text-on-surface-variant">
            Some topics have fewer than 2 answers — those are listed as insufficient evidence, not as
            weaknesses.
          </p>
        ) : (
          <p className="max-w-2xl font-body text-body-md text-on-surface-variant">
            Each covered subconcept had at least 2 answers, so topics are judged as strengths or
            weaknesses rather than “not enough evidence yet.”
          </p>
        )}
      </header>

      <div className="grid gap-gutter-md sm:grid-cols-2">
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
        <div className="rounded-sm border border-outline-variant bg-surface-container-lowest p-gutter-lg">
          <h2 className="font-title text-title-md">What drove these scores</h2>
          <p className="mt-gutter-xs font-body text-body-md text-on-surface-variant">
            Short weakness snapshot (up to 8). The study guide lists study-now, thin evidence, and
            unassessed topics for the target level — not AI prose.
          </p>
          <ul className="mt-gutter-md flex flex-col">
            {summary.recommendations.slice(0, 8).map((r) => (
              <li key={r.subconceptId} className="border-b border-dashed border-outline-variant py-gutter-sm font-body text-body-md">
                <span className="font-medium">{r.title}</span>
                <span className="text-on-surface-variant"> — {r.reason}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div>
        <h2 className="font-title text-title-md">By concept group</h2>
        <ul className="mt-gutter-md flex flex-col">
          {Object.entries(summary.byGroup).map(([id, g]) => (
            <li
              key={id}
              className="flex justify-between gap-gutter-md border-b border-outline-variant py-gutter-sm font-body text-body-md"
            >
              <span>{conceptTitle(id)}</span>
              <span className="text-on-surface-variant">
                mastery {g.mastery.toFixed(1)} · conf {g.confidence.toFixed(2)} · topics={g.evidence}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap gap-gutter-sm">
        <Link
          to={attemptId ? `/study-guide/${attemptId}` : '/study-guide'}
          className="inline-flex items-center rounded-sm border border-primary bg-primary px-gutter-lg py-gutter-sm font-label text-label-lg text-on-primary"
        >
          Open study guide
        </Link>
        <Link
          to="/assessment"
          className="inline-flex items-center rounded-sm border border-outline-variant bg-surface-container-lowest px-gutter-lg py-gutter-sm font-label text-label-lg text-primary"
        >
          New assessment
        </Link>
      </div>
    </section>
  )
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-sm border border-outline-variant bg-surface-container-lowest p-gutter-lg">
      <MetaLabel>{label}</MetaLabel>
      <p className="mt-gutter-sm font-display text-headline-lg text-primary">{value}</p>
      {hint ? <p className="mt-gutter-xs font-body text-body-md text-on-surface-variant">{hint}</p> : null}
    </div>
  )
}

function ResultList({ title, ids, empty }: { title: string; ids: string[]; empty: string }) {
  return (
    <div>
      <h2 className="font-title text-title-md">{title}</h2>
      {ids.length === 0 ? (
        <p className="mt-gutter-sm font-body text-body-md text-on-surface-variant">{empty}</p>
      ) : (
        <ul className="mt-gutter-sm list-disc space-y-1 pl-5 font-body text-body-md">
          {ids.map((id) => (
            <li key={id}>{conceptTitle(id)}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
