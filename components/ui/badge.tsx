import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

type BadgeTone = 'neutral' | 'primary' | 'cyan' | 'warning' | 'destructive'

const TONE_CLASS: Record<BadgeTone, string> = {
  neutral: 'border-border/80 bg-muted/60 text-muted-foreground',
  primary: 'border-primary/30 bg-primary/10 text-primary',
  cyan: 'border-cyan/30 bg-cyan/10 text-cyan',
  warning: 'border-warning/35 bg-warning/10 text-warning',
  destructive: 'border-destructive/35 bg-destructive/10 text-destructive',
}

interface BadgeProps extends ComponentProps<'span'> {
  tone?: BadgeTone
}

export function Badge({ className, tone = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE_CLASS[tone],
        className,
      )}
      {...props}
    />
  )
}
