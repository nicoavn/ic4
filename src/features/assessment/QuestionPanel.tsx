import { useMemo, useState } from 'react'
import type { AnswerResponse } from '@backend/assessment/engine'
import type { PublicQuestion } from '@backend/assessment/types'
import { Button } from '@/components/ui/button'
import { MetaLabel } from '@/components/MetaLabel'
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
    <div className="flex flex-col gap-gutter-lg">
      {question.scenario ? (
        <p className="rounded-sm border border-dashed border-outline-variant bg-surface-container-low px-gutter-md py-gutter-md font-body text-body-md text-on-surface-variant">
          {question.scenario}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <MetaLabel className="text-primary">[{question.type.replaceAll('_', ' ')}]</MetaLabel>
        <MetaLabel>[L{question.level}]</MetaLabel>
      </div>
      <h2 className="font-body text-headline-sm text-on-surface text-pretty">{question.prompt}</h2>

      {isRank ? (
        <ol className="flex flex-col gap-gutter-sm">
          {ranking.map((id, index) => {
            const opt = byId.get(id)
            if (!opt) return null
            return (
              <li
                key={id}
                className="flex items-center gap-gutter-md rounded-sm border border-outline-variant bg-surface-container-lowest p-gutter-md"
              >
                <span className="w-6 font-mono text-mono-sm text-primary">{index + 1}</span>
                <span className="flex-1 font-body text-body-md">{opt.label}</span>
                <div className="flex gap-gutter-xs">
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
        <fieldset className="flex w-full flex-col gap-gutter-sm">
          <legend className="sr-only">Select one answer</legend>
          {displayIds.map((id, index) => {
            const opt = byId.get(id)
            if (!opt) return null
            const active = isMulti ? selectedIds.includes(opt.id) : selectedId === opt.id
            return (
              <button
                key={opt.id}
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
                  'flex w-full items-center gap-gutter-md rounded-sm border p-gutter-md text-left transition-colors duration-100 ease-out',
                  active
                    ? 'border-primary bg-secondary-container text-on-secondary-container'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary hover:bg-surface-container-low',
                )}
              >
                <span className="font-mono text-mono-sm uppercase text-primary">
                  {LETTERS[index] ?? index + 1}.
                </span>
                <span className="font-body text-body-md">{opt.label}</span>
              </button>
            )
          })}
        </fieldset>
      )}

      <Button onClick={submit} disabled={disabled || !canSubmit}>
        Submit answer
      </Button>
    </div>
  )
}
