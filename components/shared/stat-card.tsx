import type { LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

type Tone = 'primary' | 'cyan' | 'warning' | 'destructive' | 'neutral'

const TONE_CLASS: Record<Tone, string> = {
  primary: 'border-primary/25 bg-primary/10 text-primary',
  cyan: 'border-cyan/25 bg-cyan/10 text-cyan',
  warning: 'border-warning/25 bg-warning/10 text-warning',
  destructive: 'border-destructive/25 bg-destructive/10 text-destructive',
  neutral: 'border-border/70 bg-secondary/60 text-muted-foreground',
}

interface StatCardProps {
  label: string
  value: string | number
  hint: string
  icon: LucideIcon
  tone?: Tone
  loading?: boolean
  className?: string
}

export function StatCard({ label, value, hint, icon: Icon, tone = 'neutral', loading, className }: StatCardProps) {
  return (
    <Card className={cn('flex flex-col gap-5 p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm leading-snug text-muted-foreground">{label}</p>
        <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl border', TONE_CLASS[tone])}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <div className="flex flex-col gap-1">
        {loading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <p className="text-3xl leading-none font-semibold tracking-tight tabular-nums">{value}</p>
        )}
        <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
      </div>
    </Card>
  )
}
