'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import {
  Activity,
  ArrowUpRight,
  History,
  MessageSquareText,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { useScanStore } from '@/components/providers/scan-store'
import { DemoNotice } from '@/components/shared/demo-notice'
import { PageHeader } from '@/components/shared/page-header'
import { RiskDistribution } from '@/components/shared/risk-distribution'
import { SCAN_TYPE_META } from '@/components/shared/scan-type-chip'
import { StatCard } from '@/components/shared/stat-card'
import { EmptyState } from '@/components/shared/states'
import { VerdictBadge } from '@/components/shared/verdict-badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/switch'
import { SOURCE_LABEL, formatRelativeTime } from '@/lib/format'
import { NAV_ITEMS } from '@/lib/nav'
import type { ScanRecord, Verdict } from '@/lib/types'
import { cn } from '@/lib/utils'

const QUICK_HREFS = [
  '/message-scanner',
  '/screenshot-analyzer',
  '/qr-scanner',
  '/url-checker',
  '/scam-map',
  '/assistant',
]

function ActivityRow({ scan }: { scan: ScanRecord }) {
  const meta = SCAN_TYPE_META[scan.type]
  const Icon = meta.icon
  return (
    <li className="flex items-center gap-3 py-3 sm:gap-4">
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl border', meta.chipClass)}>
        <Icon className={cn('size-4', meta.iconClass)} aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate text-sm text-foreground/90">{scan.preview}</p>
        <p className="truncate font-mono text-[10px] tracking-[0.1em] text-muted-foreground uppercase">
          {meta.label}
          {scan.source ? ` · ${SOURCE_LABEL[scan.source] ?? scan.source}` : ''} · {scan.classification}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <VerdictBadge verdict={scan.verdict} />
        <span className="font-mono text-[10px] text-muted-foreground">{formatRelativeTime(scan.createdAt)}</span>
      </div>
    </li>
  )
}

export function DashboardView() {
  const { hydrated, scans, settings } = useScanStore()
  const loading = !hydrated
  const firstName = settings.profile.name.trim().split(/\s+/)[0] || 'there'

  const stats = useMemo(() => {
    const counts: Record<Verdict, number> = { safe: 0, suspicious: 0, malicious: 0 }
    for (const scan of scans) counts[scan.verdict] += 1
    const safeMessages = scans.filter((scan) => scan.verdict === 'safe' && (scan.type === 'message' || scan.type === 'screenshot')).length
    return { counts, safeMessages, total: scans.length }
  }, [scans])

  const threatShare = stats.total === 0 ? 0 : Math.round((stats.counts.malicious / stats.total) * 100)
  const reviewShare = stats.total === 0 ? 0 : Math.round((stats.counts.suspicious / stats.total) * 100)

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${firstName}.`}
        description="Your fraud detection workspace at a glance. Run a check on anything that looks suspicious, then review what the demonstration rules flagged."
        actions={
          <>
            <Link href="/message-scanner" className={cn(buttonVariants({ size: 'lg' }), 'px-4')}>
              <MessageSquareText className="size-4" aria-hidden="true" />
              Scan a message
            </Link>
            <Link href="/url-checker" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'px-4')}>
              Check a URL
            </Link>
          </>
        }
      />

      <DemoNotice />

      <section aria-label="Workspace statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total scans"
          value={stats.total}
          hint="Across messages, screenshots, QR codes and links"
          icon={Activity}
          tone="primary"
          loading={loading}
        />
        <StatCard
          label="Threats detected"
          value={stats.counts.malicious}
          hint={stats.total === 0 ? 'No scans analysed yet' : `${threatShare}% of all saved scans`}
          icon={ShieldAlert}
          tone="destructive"
          loading={loading}
        />
        <StatCard
          label="Safe messages"
          value={stats.safeMessages}
          hint="Text and screenshot checks that cleared every rule"
          icon={ShieldCheck}
          tone="primary"
          loading={loading}
        />
        <StatCard
          label="Needs review"
          value={stats.counts.suspicious}
          hint={stats.total === 0 ? 'Nothing waiting on you' : `${reviewShare}% of all saved scans`}
          icon={TriangleAlert}
          tone="warning"
          loading={loading}
        />
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        <Card className="flex flex-col">
          <CardHeader className="flex-row items-start justify-between gap-3 pb-1">
            <div className="flex flex-col gap-1.5">
              <CardTitle>Recent scan activity</CardTitle>
              <CardDescription>The latest checks saved in this workspace.</CardDescription>
            </div>
            <Link
              href="/history"
              className="inline-flex shrink-0 items-center gap-1 rounded-md text-xs font-medium text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/30"
            >
              View all
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent className="pt-2">
            {loading ? (
              <div className="flex flex-col gap-4 py-2">
                {[0, 1, 2, 3].map((index) => (
                  <div key={index} className="flex items-center gap-4">
                    <Skeleton className="size-9 rounded-xl" />
                    <div className="flex flex-1 flex-col gap-2">
                      <Skeleton className="h-3.5 w-3/4" />
                      <Skeleton className="h-2.5 w-1/2" />
                    </div>
                    <Skeleton className="h-6 w-20 rounded-full" />
                  </div>
                ))}
              </div>
            ) : scans.length === 0 ? (
              <EmptyState
                icon={History}
                title="No scans yet"
                description="Run your first check and the result will appear here, along with a breakdown in the risk chart."
                className="border-0 bg-transparent py-8"
              >
                <Link href="/message-scanner" className={cn(buttonVariants({ size: 'sm' }))}>
                  Start with a message
                </Link>
              </EmptyState>
            ) : (
              <ul className="flex flex-col divide-y divide-border/50">
                {scans.slice(0, 5).map((scan) => (
                  <ActivityRow key={scan.id} scan={scan} />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader className="pb-1">
            <CardTitle>Risk distribution</CardTitle>
            <CardDescription>Verdicts across every saved scan.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 items-center justify-center pt-4">
            <RiskDistribution counts={stats.counts} loading={loading} />
          </CardContent>
        </Card>
      </div>

      <section aria-labelledby="quick-access-heading" className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="quick-access-heading" className="text-lg font-semibold tracking-tight">
            Quick access
          </h2>
          <p className="text-sm text-muted-foreground">Jump straight into a scanning module or intelligence tool.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {NAV_ITEMS.filter((item) => QUICK_HREFS.includes(item.href)).map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-2xl focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/30"
              >
                <Card className="flex h-full items-start gap-4 p-5 transition-colors group-hover:border-primary/40 group-hover:bg-card/90">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                    <Icon className="size-[18px]" aria-hidden="true" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold tracking-tight">{item.label}</span>
                      <ArrowUpRight
                        className="size-4 shrink-0 text-muted-foreground/60 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="text-xs leading-relaxed text-muted-foreground text-pretty">{item.description}</span>
                  </span>
                </Card>
              </Link>
            )
          })}
        </div>
      </section>

      <p className="text-xs leading-relaxed text-muted-foreground/80">
        Statistics are calculated locally from the demonstration dataset stored in this browser. You can restore or clear
        it any time in{' '}
        <Link href="/settings" className="text-primary underline-offset-4 hover:underline">
          Profile &amp; Settings
        </Link>
        .
      </p>
    </div>
  )
}
