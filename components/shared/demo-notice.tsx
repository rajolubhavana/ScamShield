'use client'

import { FlaskConical } from 'lucide-react'
import { useScanStore } from '@/components/providers/scan-store'
import { DEMO_NOTICE } from '@/lib/demo-data'
import { cn } from '@/lib/utils'

export function DemoNotice({ text = DEMO_NOTICE, className }: { text?: string; className?: string }) {
  const { hydrated, settings } = useScanStore()
  if (hydrated && !settings.preferences.showDemoBanners) return null

  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-xl border border-border/70 bg-secondary/40 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground',
        className,
      )}
    >
      <FlaskConical className="mt-0.5 size-3.5 shrink-0 text-cyan" aria-hidden="true" />
      <p className="text-pretty">
        <span className="font-mono tracking-[0.14em] text-foreground/80 uppercase">Demo data · </span>
        {text}
      </p>
    </div>
  )
}
