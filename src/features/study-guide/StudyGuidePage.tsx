import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { ResultSummary, StudyRecommendation } from '@backend/assessment/engine'
import { getAssessmentAttempt } from '@backend/assessment/api'
import { conceptTitle } from '@/data/concepts'
import { getStudyNote } from '@/data/studyNotes'
import { Button } from '@/components/ui/button'
import { backend, hasBackendEnv } from '@/lib/backend'
import {
  findHistoryEntry,
  loadHistory,
  loadStudyComplete,
  toggleStudyComplete,
} from '@/features/assessment/sessionStore'
import {
  conceptDescription,
  exportStudyGuideMarkdown,
  metaFromHistory,
  recsByBucket,
  type GuideMeta,
} from './studyGuideModel'

function Section({
  title,
  rows,
  attemptId,
  done,
  openId,
  setOpenId,
  setDone,
}: {
  title: string
  rows: StudyRecommendation[]
  attemptId: string
  done: Record<string, boolean>
  openId: string | null
  setOpenId: (id: string | null) => void
  setDone: (next: Record<string, boolean>) => void
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">None for this attempt.</p>
      ) : (
        <ol className="space-y-3">
          {rows.map((r) => {
            const expanded = openId === r.subconceptId
            const checked = Boolean(done[`${attemptId}::${r.subconceptId}`])
            const note = getStudyNote(r.subconceptId)
            return (
              <li key={r.subconceptId} className="border-b border-[var(--border)]/80 pb-3">
                <div className="flex flex-wrap items-start gap-3">
                  <label className="mt-1 flex items-center gap-2 text-sm print:hidden">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => setDone(toggleStudyComplete(attemptId, r.subconceptId))}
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
                      <span className="text-sm font-normal text-[var(--muted)]">urgency {r.priority}</span>
                    </div>
                    <div className="text-sm text-[var(--muted)]">{r.reason}</div>
                    {conceptDescription(r.subconceptId) ? (
                      <div className="mt-1 text-sm text-[var(--muted)]">{conceptDescription(r.subconceptId)}</div>
                    ) : null}
                  </button>
                </div>
                {expanded ? (
                  <div className="mt-3 space-y-2 pl-8 text-sm text-[var(--muted)]">
                    <p>
                      Mastery {r.mastery.toFixed(1)} / 45 · confidence {r.confidence.toFixed(2)} · ceiling{' '}
                      {r.ceiling ?? '—'} · asked {r.asked ?? '—'}
                    </p>
                    {r.dependsOn.length ? (
                      <p>Depends on: {r.dependsOn.map(conceptTitle).join(', ')}</p>
                    ) : (
                      <p>No listed dependencies.</p>
                    )}
                    {note ? (
                      <div className="space-y-2 text-[var(--foreground)]">
                        <p>
                          <strong>What it is.</strong> {note.what}
                        </p>
                        <p>
                          <strong>Why it matters.</strong> {note.why}
                        </p>
                        <p>
                          <strong>Good at L1.</strong> {note.good.l1}
                        </p>
                        <p>
                          <strong>Good at L2.</strong> {note.good.l2}
                        </p>
                        <p>
                          <strong>Good at L3.</strong> {note.good.l3}
                        </p>
                        <p>
                          <strong>Common wrong turns.</strong> {note.wrongTurns.join(' ')}
                        </p>
                        {note.practice.length ? (
                          <div>
                            <strong>Public practice prompts</strong>
                            <ul className="mt-1 list-disc pl-5">
                              {note.practice.map((p) => (
                                <li key={p.questionId}>
                                  {p.scenario ? <span className="text-[var(--muted)]">{p.scenario} </span> : null}
                                  {p.prompt}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="hidden print:block mt-2 pl-8 text-sm">
                    {note ? (
                      <>
                        <p>{note.what}</p>
                        <p>{note.why}</p>
                      </>
                    ) : null}
                    <p>
                      Depends on:{' '}
                      {r.dependsOn.length ? r.dependsOn.map(conceptTitle).join(', ') : 'none listed'}
                    </p>
                    <p>{checked ? 'Done' : 'Not done'}</p>
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

export function StudyGuidePage() {
  const { attemptId } = useParams()
  const navigate = useNavigate()
  const latest = loadHistory()[0]
  const local = attemptId ? findHistoryEntry(attemptId) : undefined
  const [remoteSummary, setRemoteSummary] = useState<ResultSummary | null>(null)
  const [remoteMeta, setRemoteMeta] = useState<GuideMeta | null>(null)
  const [remoteStatus, setRemoteStatus] = useState<'idle' | 'loading' | 'ready' | 'missing'>('idle')
  const [done, setDone] = useState(loadStudyComplete)
  const [openId, setOpenId] = useState<string | null>(null)

  useEffect(() => {
    if (!attemptId && latest) {
      navigate(`/study-guide/${latest.id}`, { replace: true })
    }
  }, [attemptId, latest, navigate])

  useEffect(() => {
    if (!attemptId || local || !hasBackendEnv()) return
    let cancelled = false
    void getAssessmentAttempt(backend(), attemptId)
      .then((row) => {
        if (cancelled) return
        const remote = row?.summary as ResultSummary | undefined
        if (row && remote && typeof remote === 'object' && 'recommendations' in remote) {
          setRemoteSummary(remote)
          setRemoteMeta({
            attemptId: String(row.id),
            completedAt: row.completed_at ?? undefined,
            mode: row.mode,
            targetLevel: row.target_level,
            scoringMode: 'server',
          })
          setRemoteStatus('ready')
        } else {
          setRemoteStatus('missing')
        }
      })
      .catch(() => {
        if (!cancelled) setRemoteStatus('missing')
      })
    return () => {
      cancelled = true
    }
  }, [attemptId, local])

  const summary = local?.summary ?? remoteSummary
  const meta = local ? metaFromHistory(local) : remoteMeta
  const status: 'loading' | 'ready' | 'empty' | 'missing' = !attemptId
    ? latest
      ? 'loading'
      : 'empty'
    : local
      ? 'ready'
      : hasBackendEnv()
        ? remoteStatus === 'ready'
          ? 'ready'
          : remoteStatus === 'missing'
            ? 'missing'
            : 'loading'
        : 'missing'

  const sections = useMemo(() => (summary ? recsByBucket(summary) : null), [summary])

  function exportMarkdown() {
    if (!summary || !meta) return
    const body = exportStudyGuideMarkdown({ summary, meta, done })
    const blob = new Blob([body], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'study-guide.md'
    a.click()
    URL.revokeObjectURL(url)
  }

  if (status === 'loading') {
    return (
      <section className="pt-10">
        <h1 className="text-2xl font-semibold">Study guide</h1>
        <p className="mt-2 text-[var(--muted)]">Loading this attempt…</p>
      </section>
    )
  }

  if (status === 'empty') {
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

  if (status === 'missing' || !summary || !meta || !sections) {
    return (
      <section className="pt-10">
        <h1 className="text-2xl font-semibold">Study guide unavailable</h1>
        <p className="mt-2 text-[var(--muted)]">
          This attempt is not in this browser’s history. Open it from History on the same device, or sign
          in if the attempt was saved to your account.
        </p>
        <Link className="mt-6 inline-block underline" to="/history">
          Open history
        </Link>
      </section>
    )
  }

  const noGaps =
    sections.study.length === 0 && sections.thin.length === 0 && sections.unassessed.length === 0

  return (
    <section className="space-y-8 pt-6 print:pt-0">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Study guide</h1>
          <p className="mt-2 max-w-2xl text-[var(--muted)]">
            Bound to attempt {meta.attemptId}
            {meta.completedAt ? ` · ${new Date(meta.completedAt).toLocaleString()}` : ''}
            {meta.mode ? ` · ${meta.mode}` : ''}
            {meta.targetLevel ? ` · target ${meta.targetLevel}` : ''}
            {meta.scoringMode
              ? ` · ${meta.scoringMode === 'local-demo' ? 'local demo (not authoritative)' : meta.scoringMode}`
              : ''}
            .
          </p>
          <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
            Overall mastery {summary.overallMastery.toFixed(3)} on a 0–1 normalized scale. Overall
            confidence {summary.overallConfidence.toFixed(2)} (consistency, not a grade). Urgency is
            higher when a topic should be studied sooner; weaker mastery sorts first. Lower curriculum
            study-priority numbers are more foundational.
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

      {noGaps ? (
        <p className="text-[var(--muted)]">
          No study gaps flagged for this attempt. Solid topics are listed below if you want to review
          them.
        </p>
      ) : null}

      <Section
        title="Study now"
        rows={sections.study}
        attemptId={meta.attemptId}
        done={done}
        openId={openId}
        setOpenId={setOpenId}
        setDone={setDone}
      />
      <Section
        title="Thin evidence"
        rows={sections.thin}
        attemptId={meta.attemptId}
        done={done}
        openId={openId}
        setOpenId={setOpenId}
        setDone={setDone}
      />
      <Section
        title="Not assessed"
        rows={sections.unassessed}
        attemptId={meta.attemptId}
        done={done}
        openId={openId}
        setOpenId={setOpenId}
        setDone={setDone}
      />
      <Section
        title="Already solid"
        rows={sections.solid}
        attemptId={meta.attemptId}
        done={done}
        openId={openId}
        setOpenId={setOpenId}
        setDone={setDone}
      />
    </section>
  )
}
