import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function MetaLabel({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <span className={cn('font-mono text-mono-sm uppercase text-on-surface-variant', className)}>
      {children}
    </span>
  )
}
