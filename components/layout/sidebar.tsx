'use client'

import { IS_BACKEND_CONFIGURED } from '@/lib/api'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { PanelLeftClose, PanelLeftOpen, ShieldCheck, X } from 'lucide-react'
import { NAV_SECTIONS } from '@/lib/nav'
import { cn } from '@/lib/utils'

interface SidebarProps {
  collapsed: boolean
  onToggle?: () => void
  onClose?: () => void
  onNavigate?: () => void
  className?: string
}

export function Sidebar({ collapsed, onToggle, onClose, onNavigate, className }: SidebarProps) {
  const pathname = usePathname()
  const environmentLabel = IS_BACKEND_CONFIGURED
  ? 'Hybrid environment'
  : 'Demo environment'

const environmentDescription = IS_BACKEND_CONFIGURED
  ? 'Message scanning uses the FastAPI ML model. Other scanners currently use demo checks.'
  : 'Rule-based checks on this device. No ML inference or live threat feeds.'

  return (
    <aside
      className={cn(
        'flex h-svh flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out',
        collapsed ? 'w-[76px]' : 'w-[268px]',
        className,
      )}
    >
      <div className={cn('flex h-16 shrink-0 items-center gap-2.5 px-4', collapsed && 'justify-center px-2')}>
        <Link
          href="/"
          onClick={onNavigate}
          className="flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/30"
          aria-label="ScamShield — go to dashboard"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/35 bg-primary/10 text-primary shadow-[0_0_20px_-6px_color-mix(in_oklab,var(--primary)_60%,transparent)]">
            <ShieldCheck className="size-[18px]" aria-hidden="true" />
          </span>
          {!collapsed ? (
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-[15px] font-semibold tracking-tight">
                Scam<span className="text-primary">Shield</span>
              </span>
              <span className="font-mono text-[9px] tracking-[0.2em] text-muted-foreground uppercase">Fraud Detection</span>
            </span>
          ) : null}
        </Link>

        {!collapsed && onToggle ? (
          <button
            type="button"
            onClick={onToggle}
            aria-label="Collapse sidebar"
            aria-expanded={true}
            className="ml-auto hidden size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/30 lg:flex"
          >
            <PanelLeftClose className="size-4" aria-hidden="true" />
          </button>
        ) : null}

        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="ml-auto flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/30"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {collapsed && onToggle ? (
        <div className="flex justify-center pb-2">
          <button
            type="button"
            onClick={onToggle}
            aria-label="Expand sidebar"
            aria-expanded={false}
            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/30"
          >
            <PanelLeftOpen className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <nav aria-label="Primary" className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-3 py-3">
        {NAV_SECTIONS.map((section) => (
          <div key={section.label} className="flex flex-col gap-1">
            {collapsed ? (
              <span className="sr-only">{section.label}</span>
            ) : (
              <p className="px-3 pb-1 font-mono text-[10px] tracking-[0.2em] text-muted-foreground/70 uppercase">{section.label}</p>
            )}
            {collapsed ? <span aria-hidden="true" className="mx-auto mb-1.5 h-px w-7 bg-sidebar-border" /> : null}
            <ul className="flex flex-col gap-1">
              {section.items.map((item) => {
                const active = item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`)
                const Icon = item.icon
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        'group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/30',
                        active
                          ? 'border-primary/25 bg-primary/10 text-primary'
                          : 'border-transparent text-sidebar-foreground/75 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground',
                        collapsed && 'justify-center px-0 py-2.5',
                      )}
                    >
                      <Icon
                        className={cn(
                          'size-[18px] shrink-0 transition-colors',
                          active ? 'text-primary' : 'text-muted-foreground group-hover:text-sidebar-foreground',
                        )}
                        aria-hidden="true"
                      />
                      <span className={cn('truncate', collapsed && 'sr-only')}>{item.label}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className={cn('shrink-0 px-3 pb-4', collapsed && 'px-2')}>
  {collapsed ? (
    <div
      className="flex justify-center"
      title={`${environmentLabel} — ${environmentDescription}`}
    >
      <span className="relative flex size-2.5">
        <span
          className="absolute inline-flex size-full animate-ping-slow rounded-full bg-primary/70"
          aria-hidden="true"
        />
        <span
          className="relative inline-flex size-2.5 rounded-full bg-primary"
          aria-hidden="true"
        />
      </span>
      <span className="sr-only">{environmentLabel}</span>
    </div>
  ) : (
    <div className="flex flex-col gap-1 rounded-xl border border-sidebar-border bg-sidebar-accent/40 px-3.5 py-3">
      <p className="flex items-center gap-2 text-xs font-medium text-sidebar-foreground">
        <span className="relative flex size-2">
          <span
            className="absolute inline-flex size-full animate-ping-slow rounded-full bg-primary/70"
            aria-hidden="true"
          />
          <span
            className="relative inline-flex size-2 rounded-full bg-primary"
            aria-hidden="true"
          />
        </span>
        {environmentLabel}
      </p>

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {environmentDescription}
      </p>
    </div>
  )}
</div>
    </aside>
  )
}
