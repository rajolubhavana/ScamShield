import { Skeleton } from '@/components/ui/switch'
import type { Verdict } from '@/lib/types'

interface RiskDistributionProps {
  counts: Record<Verdict, number>
  loading?: boolean
}

const SEGMENTS: { key: Verdict; label: string; color: string; dotClass: string }[] = [
  { key: 'safe', label: 'Safe', color: 'var(--primary)', dotClass: 'bg-primary' },
  { key: 'suspicious', label: 'Suspicious', color: 'var(--warning)', dotClass: 'bg-warning' },
  { key: 'malicious', label: 'Malicious', color: 'var(--destructive)', dotClass: 'bg-destructive' },
]

const RADIUS = 60
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const SIZE = 168

export function RiskDistribution({ counts, loading }: RiskDistributionProps) {
  const total = counts.safe + counts.suspicious + counts.malicious
  const active = SEGMENTS.filter((segment) => counts[segment.key] > 0)
  const gap = active.length > 1 ? 4 : 0

  let offset = 0
  const arcs = active.map((segment) => {
    const fraction = counts[segment.key] / total
    const length = fraction * CIRCUMFERENCE
    const arc = {
      ...segment,
      dash: `${Math.max(length - gap, 0.5)} ${CIRCUMFERENCE - Math.max(length - gap, 0.5)}`,
      offset: -offset,
      percent: Math.round(fraction * 100),
    }
    offset += length
    return arc
  })

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-5">
        <Skeleton className="size-[168px] rounded-full" />
        <div className="flex w-full flex-col gap-2.5">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative size-[168px]" role="img" aria-label={`Risk distribution across ${total} scans`}>
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full" aria-hidden="true">
          <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke="var(--muted)" strokeWidth={15} />
          {arcs.map((arc) => (
            <circle
              key={arc.key}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke={arc.color}
              strokeWidth={15}
              strokeDasharray={arc.dash}
              strokeDashoffset={arc.offset}
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5">
          <span className="text-3xl leading-none font-semibold tracking-tight tabular-nums">{total}</span>
          <span className="font-mono text-[9px] tracking-[0.2em] text-muted-foreground uppercase">scans</span>
        </div>
      </div>

      <ul className="flex w-full flex-col gap-2.5">
        {SEGMENTS.map((segment) => {
          const count = counts[segment.key]
          const percent = total === 0 ? 0 : Math.round((count / total) * 100)
          return (
            <li key={segment.key} className="flex items-center gap-3 text-sm">
              <span className={`size-2 shrink-0 rounded-full ${segment.dotClass}`} aria-hidden="true" />
              <span className="text-muted-foreground">{segment.label}</span>
              <span className="ml-auto font-mono text-xs tabular-nums text-foreground/90">{count}</span>
              <span className="w-10 text-right font-mono text-[11px] tabular-nums text-muted-foreground">{percent}%</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
