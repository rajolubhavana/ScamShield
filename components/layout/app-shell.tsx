'use client'

import { useCallback, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { findNavLocation } from '@/lib/nav'
import { Sidebar } from './sidebar'
import { Topbar } from './topbar'

const SIDEBAR_KEY = 'scamshield.sidebar.v1'

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const location = findNavLocation(pathname)
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(SIDEBAR_KEY) === 'collapsed')
    } catch {
      setCollapsed(false)
    }
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!mobileOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileOpen])

  const toggleCollapsed = useCallback(() => {
    setCollapsed((previous) => {
      const next = !previous
      try {
        window.localStorage.setItem(SIDEBAR_KEY, next ? 'collapsed' : 'expanded')
      } catch {
        // Preference persistence is optional.
      }
      return next
    })
  }, [])

  const closeMobile = useCallback(() => setMobileOpen(false), [])

  return (
    <div className="relative flex min-h-svh">
      <a
        href="#main-content"
        className="sr-only z-[100] rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to main content
      </a>

      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div
          className="absolute inset-0 bg-grid opacity-40"
          style={{ maskImage: 'radial-gradient(ellipse 90% 65% at 50% 0%, black, transparent 78%)' }}
        />
        <div
          className="absolute inset-x-0 top-0 h-[460px]"
          style={{
            background:
              'radial-gradient(55% 100% at 50% 0%, color-mix(in oklab, var(--primary) 13%, transparent), transparent 72%)',
          }}
        />
      </div>

      <Sidebar collapsed={collapsed} onToggle={toggleCollapsed} className="sticky top-0 hidden lg:flex" />

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-background/70 backdrop-blur-sm"
            onClick={closeMobile}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Main navigation"
            className="absolute inset-y-0 left-0 animate-in shadow-2xl duration-200 slide-in-from-left"
          >
            <Sidebar collapsed={false} onClose={closeMobile} onNavigate={closeMobile} />
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar location={location} onOpenMobile={() => setMobileOpen(true)} />
        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-6 pb-16 focus:outline-none sm:px-6 lg:px-8 lg:pt-8">
          <div key={pathname} className="animate-rise">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
