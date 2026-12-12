import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { ResultSummary } from '@backend/assessment/engine'
import { conceptTitle } from '@/data/concepts'
import { Button } from '@/components/ui/button'
import { loadHistory, loadStudyComplete, toggleStudyComplete } from '@/features/assessment/sessionStore'

export function StudyGuidePage() {
  const location = useLocation()
  const fromState = (location.state as { summary?: ResultSummary } | null)?.summary
  const latest = loadHistory()[0]?.summary
  const summary = fromState ?? latest
  const [done, setDone] = useState(loadStudyComplete)
  const [openId, setOpenId] = useState<string | null>(null)

  const rows = useMemo(() => summary?.recommendations ?? [], [summary])

  function exportMarkdown() {
    if (!summary) return
    const lines = [
      '# Study guide',
      '',
      `Overall mastery: ${summary.overallMastery.toFixed(1)}`,
      `Overall confidence: ${summary.overallConfidence.toFixed(2)}`,
      '',
      '## Priority list',
      ...rows.map(
        (r, i) =>
          `${i + 1}. **${r.title}** (priority ${r.priority}) — ${r.reason} _(mastery ${r.mastery.toFixed(1)}, conf ${r.confidence.toFixed(2)})_`,
      ),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'study-guide.md'
    a.click()
    URL.revokeObjectURL(url)
  }

  if (!summary) {
    return (
      <section className="pt-10">
        <h1 className="text-2xl font-semibold">Study guide</h1>
        <p className="mt-2 text-[var(--muted)]">Complete an assessment to derive recommendations.</p>
        <Link className="mt-6 inline-block underline" to="/assessment">
          Start assessment
        </Link>
      </section>
    )
  }

  return (
    <section className="space-y-8 pt-6 print:pt-0">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Study guide</h1>
          <p className="mt-2 max-w-2xl text-[var(--muted)]">
            Derived from your results and curriculum priorities — no AI plan tables.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button variant="outline" onClick={exportMarkdown}>
            Export Markdown
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            Print
          </Button>
        </div>
      </header>

      <ol className="space-y-3">
        {rows.map((r) => {
          const expanded = openId === r.subconceptId
          const checked = Boolean(done[r.subconceptId])
          return (
            <li key={r.subconceptId} className="border-b border-[var(--border)]/80 pb-3">
              <div className="flex flex-wrap items-start gap-3">
                <label className="mt-1 flex items-center gap-2 text-sm print:hidden">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => setDone(toggleStudyComplete(r.subconceptId))}
                  />
                  Done
                </label>
                <button
                  type="button"
                  className="flex-1 text-left"
                  onClick={() => setOpenId(expanded ? null : r.subconceptId)}
                >
                  <div className="font-semibold">
                    {r.title}{' '}
                    <span className="text-sm font-normal text-[var(--muted)]">p{r.priority}</span>
                  </div>
                  <div className="text-sm text-[var(--muted)]">{r.reason}</div>
                </button>
              </div>
              {expanded ? (
                <div className="mt-3 pl-8 text-sm text-[var(--muted)]">
                  <p>
                    Mastery {r.mastery.toFixed(1)} · confidence {r.confidence.toFixed(2)}
                  </p>
                  {r.dependsOn.length ? (
                    <p className="mt-1">Depends on: {r.dependsOn.map(conceptTitle).join(', ')}</p>
                  ) : (
                    <p className="mt-1">No listed dependencies.</p>
                  )}
                </div>
              ) : null}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
