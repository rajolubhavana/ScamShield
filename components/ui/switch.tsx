'use client'

import { cn } from '@/lib/utils'

interface SwitchProps {
  id?: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  'aria-label'?: string
  'aria-describedby'?: string
}

export function Switch({ id, checked, onCheckedChange, disabled, ...aria }: SwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'border-primary/60 bg-primary/25' : 'border-border bg-muted',
      )}
      {...aria}
    >
      <span
        aria-hidden="true"
        className={cn(
          'block size-4 rounded-full bg-muted-foreground transition-transform duration-200',
          checked ? 'translate-x-6 bg-primary' : 'translate-x-1',
        )}
      />
    </button>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-lg bg-muted/80', className)} />
}
