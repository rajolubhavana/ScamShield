import type { ComponentProps } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

const FIELD_CLASS =
  'w-full border border-input/80 bg-background/60 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors focus-visible:border-primary/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive/70'

export function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  return <input type={type} data-slot="input" className={cn(`${FIELD_CLASS} h-10 rounded-xl px-3.5`, className)} {...props} />
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea data-slot="textarea" className={cn(`${FIELD_CLASS} min-h-24 rounded-xl px-3.5 py-3 leading-relaxed`, className)} {...props} />
  )
}

export function Select({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <div className={cn('relative', className)}>
      <select data-slot="select" className={cn(`${FIELD_CLASS} h-10 appearance-none rounded-xl pl-3.5 pr-9`)} {...props}>
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  )
}
