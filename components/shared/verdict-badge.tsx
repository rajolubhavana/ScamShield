import { RISK_META, VERDICT_META } from '@/lib/format'
import type { RiskLevel, Verdict } from '@/lib/types'
import { cn } from '@/lib/utils'

export function VerdictBadge({ verdict, className }: { verdict: Verdict; className?: string }) {
  const meta = VERDICT_META[verdict]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap',
        meta.badgeClass,
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', meta.dotClass)} aria-hidden="true" />
      {meta.label}
    </span>
  )
}

export function RiskLabel({ level, className }: { level: RiskLevel; className?: string }) {
  const meta = RISK_META[level]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] uppercase',
        meta.textClass,
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', meta.dotClass)} aria-hidden="true" />
      {meta.label}
    </span>
  )
}

export function RiskLevelChip({ level, score, className }: { level: RiskLevel; score?: number; className?: string }) {
  const meta = RISK_META[level]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap',
        meta.badgeClass,
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', meta.dotClass)} aria-hidden="true" />
      {meta.label}
      {typeof score === 'number' ? <span className="font-mono text-[11px] tabular-nums opacity-80">{score}</span> : null}
    </span>
  )
}
