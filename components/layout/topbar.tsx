'use client'

import Link from 'next/link'
import { ChevronRight, Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useScanStore } from '@/components/providers/scan-store'
import { IS_BACKEND_CONFIGURED } from '@/lib/api'
import { initialsFor } from '@/lib/format'
import type { NavItem, NavSection } from '@/lib/nav'
import { cn } from '@/lib/utils'

interface TopbarProps {
  location: { section: NavSection; item: NavItem } | null
  onOpenMobile: () => void
}

export function Topbar({ location, onOpenMobile }: TopbarProps) {
  const { settings } = useScanStore()
  const initials = initialsFor(settings.profile.name || 'ScamShield User')

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border/60 bg-background/75 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="lg:hidden"
        aria-label="Open navigation"
        onClick={onOpenMobile}
      >
        <Menu className="size-5" aria-hidden="true" />
      </Button>

      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2">
        <span className="hidden font-mono text-[10px] tracking-[0.2em] text-muted-foreground/70 uppercase sm:inline">
          {location?.section.label ?? 'ScamShield'}
        </span>
        <ChevronRight className="hidden size-3.5 text-muted-foreground/40 sm:inline" aria-hidden="true" />
        <span className="truncate text-sm font-medium">{location?.item.label ?? 'ScamShield'}</span>
      </nav>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <span
          className={cn(
            'inline-flex items-center gap-2 rounded-full border px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] uppercase',
            IS_BACKEND_CONFIGURED
              ? 'border-cyan/35 bg-cyan/10 text-cyan'
              : 'border-border/80 bg-card/60 text-muted-foreground',
          )}
        >
          <span className={cn('size-1.5 rounded-full', IS_BACKEND_CONFIGURED ? 'bg-cyan' : 'bg-primary')} aria-hidden="true" />
          {IS_BACKEND_CONFIGURED ? 'FastAPI connected' : 'Demo engine'}
        </span>

        <Link
          href="/settings"
          className="flex items-center gap-2 rounded-full border border-border/70 bg-card/60 py-1 pr-1 transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/30 sm:pr-3"
          aria-label={`Profile and settings for ${settings.profile.name}`}
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-primary/15 font-mono text-[10px] font-semibold text-primary">
            {initials}
          </span>
          <span className="hidden max-w-[130px] truncate text-xs text-muted-foreground sm:inline">{settings.profile.name}</span>
        </Link>
      </div>
    </header>
  )
}
