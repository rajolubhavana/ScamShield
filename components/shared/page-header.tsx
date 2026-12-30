import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface PageHeaderProps {
  eyebrow: string
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  className?: string
}

export function PageHeader({ eyebrow, title, description, actions, className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-5 border-b border-border/60 pb-6 md:flex-row md:items-end md:justify-between md:gap-8',
        className,
      )}
    >
      <div className="flex max-w-2xl flex-col gap-2">
        <p className="font-mono text-[11px] font-medium tracking-[0.22em] text-primary uppercase">{eyebrow}</p>
        <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">{title}</h1>
        {description ? (
          <p className="text-sm leading-relaxed text-muted-foreground text-pretty sm:text-[15px]">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  )
}
