import { useMemo, useState } from 'react'
import type { AnswerResponse } from '@backend/assessment/engine'
import type { PublicQuestion } from '@backend/assessment/types'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { presentedOptionIds, rankingStartOrder } from './presentation'

type Props = {
  question: PublicQuestion
  attemptId: string
  onSubmit: (response: AnswerResponse) => void
  disabled?: boolean
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

export function QuestionPanel({ question, attemptId, onSubmit, disabled }: Props) {
  const optionKey = question.options.map((o) => o.id).join('|')
  const displayIds = useMemo(
    () => presentedOptionIds(optionKey.split('|'), attemptId, question.id),
    [attemptId, question.id, optionKey],
  )
  const optionIds = optionKey.split('|')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [ranking, setRanking] = useState<string[]>(() =>
    rankingStartOrder(optionIds, attemptId, question.id, question.rankStart),
  )

  const isMulti = question.type === 'multi_select'
  const isRank = question.type === 'ranking'
  const isSingleLike =
    question.type === 'single' ||
    question.type === 'incorrect_assumption' ||
    question.type === 'trade_off' ||
    question.type === 'consequence'

  function moveRank(id: string, dir: -1 | 1) {
    setRanking((prev) => {
      const i = prev.indexOf(id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= prev.length) return prev
      const next = [...prev]
      const tmp = next[i]!
      next[i] = next[j]!
      next[j] = tmp
      return next
    })
  }

  function submit() {
    if (isRank) onSubmit({ ranking })
    else if (isMulti) onSubmit({ selectedIds })
    else if (selectedId) onSubmit({ selectedId })
  }

  const canSubmit = isRank || (isMulti ? selectedIds.length > 0 : Boolean(selectedId))
  const byId = new Map(question.options.map((o) => [o.id, o]))

  return (
    <div className="space-y-6">
      {question.scenario ? (
        <p className="rounded-md border border-[var(--border)]/80 bg-[var(--surface)] px-4 py-3 text-sm text-[var(--muted)]">
          {question.scenario}
        </p>
      ) : null}
      <h2 className="text-xl font-semibold tracking-tight md:text-2xl">{question.prompt}</h2>
      <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
        {question.type.replaceAll('_', ' ')} · L{question.level}
      </p>

      {isRank ? (
        <ol className="space-y-2">
          {ranking.map((id, index) => {
            const opt = byId.get(id)
            if (!opt) return null
            return (
              <li
                key={id}
                className="flex items-center gap-3 rounded-md border border-[var(--border)] bg-[var(--surface-strong)] px-3 py-2"
              >
                <span className="w-6 text-sm font-semibold text-[var(--accent)]">{index + 1}</span>
                <span className="flex-1 text-sm">{opt.label}</span>
                <div className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => moveRank(id, -1)} disabled={disabled || index === 0}>
                    Up
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => moveRank(id, 1)}
                    disabled={disabled || index === ranking.length - 1}
                  >
                    Down
                  </Button>
                </div>
              </li>
            )
          })}
        </ol>
      ) : (
        <ul className="space-y-2">
          {displayIds.map((id, index) => {
            const opt = byId.get(id)
            if (!opt) return null
            const active = isMulti ? selectedIds.includes(opt.id) : selectedId === opt.id
            return (
              <li key={opt.id}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    if (isMulti) {
                      setSelectedIds((prev) =>
                        prev.includes(opt.id) ? prev.filter((x) => x !== opt.id) : [...prev, opt.id],
                      )
                    } else if (isSingleLike) {
                      setSelectedId(opt.id)
                    }
                  }}
                  className={cn(
                    'w-full rounded-md border px-4 py-3 text-left text-sm transition-colors',
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent)]/10'
                      : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-strong)]',
                  )}
                >
                  <span className="mr-2 font-semibold text-[var(--accent)]">{LETTERS[index] ?? index + 1}.</span>
                  {opt.label}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <Button onClick={submit} disabled={disabled || !canSubmit}>
        Submit answer
      </Button>
    </div>
  )
}
