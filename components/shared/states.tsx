import type { ReactNode } from 'react'
import { LoaderCircle, TriangleAlert, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  children?: ReactNode
  className?: string
}

export function EmptyState({ icon: Icon, title, description, children, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border/70 bg-background/25 px-6 py-10 text-center',
        className,
      )}
    >
      <div className="flex size-12 items-center justify-center rounded-2xl border border-border/70 bg-card text-muted-foreground">
        <Icon className="size-5" aria-hidden="true" />
      </div>
      <div className="flex max-w-sm flex-col gap-1">
        <h3 className="text-sm font-semibold text-balance">{title}</h3>
        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>
      </div>
      {children ? <div className="mt-1 flex flex-wrap items-center justify-center gap-2">{children}</div> : null}
    </div>
  )
}

interface ErrorStateProps {
  title?: string
  message: string
  onRetry?: () => void
  retryLabel?: string
  className?: string
}

export function ErrorState({ title = 'Something went wrong', message, onRetry, retryLabel = 'Try again', className }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn('flex items-start gap-3 rounded-2xl border border-destructive/35 bg-destructive/5 px-4 py-4', className)}
    >
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="text-sm font-semibold text-destructive">{title}</p>
        <p className="text-sm leading-relaxed text-muted-foreground">{message}</p>
        {onRetry ? (
          <div>
            <Button type="button" variant="outline" size="sm" onClick={onRetry} className="mt-1">
              {retryLabel}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function ResultSkeleton({ label = 'Running analysis…' }: { label?: string }) {
  return (
    <div
      aria-live="polite"
      aria-busy="true"
      className="flex flex-col gap-5 rounded-2xl border border-border/70 bg-card p-5 sm:p-6"
    >
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        <div className="relative flex size-[152px] shrink-0 items-center justify-center">
          <Skeleton className="absolute inset-3 rounded-full" />
          <LoaderCircle className="size-7 animate-spin text-primary" aria-hidden="true" />
        </div>
        <div className="flex w-full flex-col gap-3">
          <div className="flex items-center gap-2">
            <LoaderCircle className="size-3.5 animate-spin text-primary" aria-hidden="true" />
            <p className="font-mono text-[11px] tracking-[0.18em] text-muted-foreground uppercase">{label}</p>
          </div>
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-5/6" />
        </div>
      </div>
      <div className="relative h-1 overflow-hidden rounded-full bg-muted">
        <span className="absolute inset-y-0 left-0 w-1/3 animate-scan rounded-full bg-primary/80" aria-hidden="true" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
      <span className="sr-only">{label}</span>
    </div>
  )
}
