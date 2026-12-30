'use client'

import { Fragment, useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronDown, History, Search, Trash2, X } from 'lucide-react'
import { useScanStore } from '@/components/providers/scan-store'
import { PageHeader } from '@/components/shared/page-header'
import { SCAN_TYPE_META, ScanTypeChip } from '@/components/shared/scan-type-chip'
import { EmptyState } from '@/components/shared/states'
import { RiskLevelChip, VerdictBadge } from '@/components/shared/verdict-badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Select } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/switch'
import { SOURCE_LABEL, formatDateTime, formatShortDate, formatTime } from '@/lib/format'
import type { RiskLevel, ScanRecord, ScanType, Verdict } from '@/lib/types'
import { cn } from '@/lib/utils'

type TypeFilter = 'all' | ScanType
type VerdictFilter = 'all' | Verdict
type RiskFilter = 'all' | RiskLevel
type RangeFilter = 'all' | '24h' | '7d' | '30d'

const RANGE_MS: Record<Exclude<RangeFilter, 'all'>, number> = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
}

const TYPE_HREF: Record<ScanType, string> = {
  message: '/message-scanner',
  screenshot: '/screenshot-analyzer',
  qr: '/qr-scanner',
  url: '/url-checker',
}

function ScanDetail({ scan, onRemove }: { scan: ScanRecord; onRemove: () => void }) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border/60 bg-card/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">Saved record</p>
          <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
            {scan.summary ?? 'No summary was stored with this scan. Run the module again to see the full explanation.'}
          </p>
        </div>
        <Link
          href={TYPE_HREF[scan.type]}
          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'shrink-0')}
        >
          Re-run in {SCAN_TYPE_META[scan.type].label} module
        </Link>
      </div>

      {scan.indicators && scan.indicators.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold">Matched indicators</p>
          <ul className="flex flex-col divide-y divide-border/50 overflow-hidden rounded-lg border border-border/60 bg-background/30">
            {scan.indicators.slice(0, 6).map((indicator) => (
              <li key={indicator.id} className="flex items-start justify-between gap-3 px-3 py-2">
                <div className="flex min-w-0 flex-col">
                  <span className="text-xs font-medium text-foreground/90">{indicator.label}</span>
                  <span className="text-[11px] leading-relaxed break-words text-muted-foreground">{indicator.detail}</span>
                </div>
                <span className="shrink-0 rounded-md border border-border/70 bg-background/50 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  +{indicator.weight}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-3">
        <p className="font-mono text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
          {formatDateTime(scan.createdAt)} · {scan.engine === 'fastapi' ? 'FastAPI backend' : 'Demo rule engine'} · score{' '}
          {scan.score}/100
        </p>
        <Button type="button" variant="ghost" size="sm" onClick={onRemove} className="text-destructive hover:bg-destructive/10 hover:text-destructive">
          <Trash2 className="size-3.5" aria-hidden="true" />
          Remove from history
        </Button>
      </div>
    </div>
  )
}

export function ScanHistory() {
  const { hydrated, scans, removeScan } = useScanStore()
  const loading = !hydrated
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [verdictFilter, setVerdictFilter] = useState<VerdictFilter>('all')
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all')
  const [rangeFilter, setRangeFilter] = useState<RangeFilter>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const filtersActive = query.trim() !== '' || typeFilter !== 'all' || verdictFilter !== 'all' || riskFilter !== 'all' || rangeFilter !== 'all'

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const now = Date.now()
    return [...scans]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter((scan) => {
        if (typeFilter !== 'all' && scan.type !== typeFilter) return false
        if (verdictFilter !== 'all' && scan.verdict !== verdictFilter) return false
        if (riskFilter !== 'all' && scan.riskLevel !== riskFilter) return false
        if (rangeFilter !== 'all' && now - new Date(scan.createdAt).getTime() > RANGE_MS[rangeFilter]) return false
        if (needle) {
          const haystack = [
            scan.preview,
            scan.classification,
            SCAN_TYPE_META[scan.type].label,
            scan.source ? SOURCE_LABEL[scan.source] ?? scan.source : '',
          ]
            .join(' ')
            .toLowerCase()
          if (!haystack.includes(needle)) return false
        }
        return true
      })
  }, [scans, query, typeFilter, verdictFilter, riskFilter, rangeFilter])

  const clearFilters = () => {
    setQuery('')
    setTypeFilter('all')
    setVerdictFilter('all')
    setRiskFilter('all')
    setRangeFilter('all')
  }

  const toggleExpanded = (id: string) => setExpandedId((current) => (current === id ? null : id))

  const handleRemove = (id: string) => {
    removeScan(id)
    setExpandedId((current) => (current === id ? null : current))
  }

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <PageHeader
        eyebrow="Workspace"
        title="Scan History"
        description="Every saved check, searchable and filterable. Demonstration records are seeded on first load; your own scans are added on top."
      />

      <Card>
        <div className="flex flex-col gap-3 p-4 sm:p-5">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search previews, classifications or sources…"
                className="pl-10"
                aria-label="Search scan history"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
              <Select
                aria-label="Filter by scan type"
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value as TypeFilter)}
                className="w-full sm:w-[150px]"
              >
                <option value="all">All scan types</option>
                <option value="message">Message</option>
                <option value="screenshot">Screenshot</option>
                <option value="qr">QR code</option>
                <option value="url">URL</option>
              </Select>
              <Select
                aria-label="Filter by prediction"
                value={verdictFilter}
                onChange={(event) => setVerdictFilter(event.target.value as VerdictFilter)}
                className="w-full sm:w-[160px]"
              >
                <option value="all">All predictions</option>
                <option value="safe">Safe</option>
                <option value="suspicious">Suspicious</option>
                <option value="malicious">Malicious</option>
              </Select>
              <Select
                aria-label="Filter by risk level"
                value={riskFilter}
                onChange={(event) => setRiskFilter(event.target.value as RiskFilter)}
                className="w-full sm:w-[150px]"
              >
                <option value="all">All risk levels</option>
                <option value="low">Low risk</option>
                <option value="medium">Medium risk</option>
                <option value="high">High risk</option>
              </Select>
              <Select
                aria-label="Filter by date range"
                value={rangeFilter}
                onChange={(event) => setRangeFilter(event.target.value as RangeFilter)}
                className="w-full sm:w-[150px]"
              >
                <option value="all">All time</option>
                <option value="24h">Last 24 hours</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
              </Select>
              <Button
                type="button"
                variant="ghost"
                size="lg"
                onClick={clearFilters}
                disabled={!filtersActive}
                className="col-span-2 h-10 sm:col-span-1"
              >
                <X className="size-4" aria-hidden="true" />
                Clear filters
              </Button>
            </div>
          </div>
          <p aria-live="polite" className="text-xs text-muted-foreground">
            {loading
              ? 'Loading saved scans…'
              : `Showing ${filtered.length} of ${scans.length} saved scan${scans.length === 1 ? '' : 's'}${
                  filtersActive ? ' · filters active' : ''
                }`}
          </p>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex flex-col gap-4 p-5">
            {[0, 1, 2, 3, 4].map((index) => (
              <div key={index} className="flex items-center gap-4">
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-6 w-20 rounded-lg" />
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-6 w-28 rounded-full" />
              </div>
            ))}
          </div>
        ) : scans.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={History}
              title="No scan history yet"
              description="Results you analyse in the scanning modules will be saved here automatically. You can also restore the demonstration dataset in Profile & Settings."
              className="border-0 bg-transparent py-10"
            >
              <Link href="/message-scanner" className={cn(buttonVariants({ size: 'sm' }))}>
                Run your first scan
              </Link>
            </EmptyState>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={Search}
              title="No scans match these filters"
              description="Try a broader date range, a different prediction, or clear the search text."
              className="border-0 bg-transparent py-10"
            >
              <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            </EmptyState>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Saved scan history</caption>
                <thead className="border-b border-border/60 bg-background/30">
                  <tr className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
                    <th scope="col" className="px-5 py-3 font-medium">Scan</th>
                    <th scope="col" className="px-4 py-3 font-medium">Type</th>
                    <th scope="col" className="px-4 py-3 font-medium">Date</th>
                    <th scope="col" className="px-4 py-3 font-medium">Prediction</th>
                    <th scope="col" className="px-4 py-3 font-medium">Risk level</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {filtered.map((scan) => {
                    const expanded = expandedId === scan.id
                    return (
                      <Fragment key={scan.id}>
                        <tr className="align-middle transition-colors hover:bg-background/30">
                          <td className="max-w-[340px] px-5 py-3.5">
                            <div className="flex flex-col gap-0.5">
                              <p className="truncate text-sm text-foreground/90">{scan.preview}</p>
                              <p className="truncate text-xs text-muted-foreground">
                                {scan.classification}
                                {scan.source ? ` · via ${SOURCE_LABEL[scan.source] ?? scan.source}` : ''}
                              </p>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <ScanTypeChip type={scan.type} />
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <div className="flex flex-col">
                              <span className="text-sm text-foreground/90">{formatShortDate(scan.createdAt)}</span>
                              <span className="font-mono text-[11px] text-muted-foreground">{formatTime(scan.createdAt)}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <VerdictBadge verdict={scan.verdict} />
                          </td>
                          <td className="px-4 py-3.5">
                            <RiskLevelChip level={scan.riskLevel} score={scan.score} />
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              aria-expanded={expanded}
                              aria-controls={`scan-detail-${scan.id}`}
                              onClick={() => toggleExpanded(scan.id)}
                            >
                              {expanded ? 'Hide' : 'View'}
                              <ChevronDown
                                className={cn('size-3.5 transition-transform', expanded && 'rotate-180')}
                                aria-hidden="true"
                              />
                            </Button>
                          </td>
                        </tr>
                        {expanded ? (
                          <tr id={`scan-detail-${scan.id}`} className="bg-background/25">
                            <td colSpan={6} className="px-5 py-4">
                              <ScanDetail scan={scan} onRemove={() => handleRemove(scan.id)} />
                            </td>
                          </tr>
                        ) : null}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <ul className="flex flex-col divide-y divide-border/50 md:hidden">
              {filtered.map((scan) => {
                const expanded = expandedId === scan.id
                return (
                  <li key={scan.id} className="flex flex-col">
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={`scan-card-detail-${scan.id}`}
                      onClick={() => toggleExpanded(scan.id)}
                      className="flex flex-col gap-2.5 px-4 py-4 text-left transition-colors hover:bg-background/30 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-primary/30"
                    >
                      <span className="flex items-center justify-between gap-3">
                        <ScanTypeChip type={scan.type} />
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {formatShortDate(scan.createdAt)} · {formatTime(scan.createdAt)}
                        </span>
                      </span>
                      <span className="line-clamp-2 text-sm text-foreground/90">{scan.preview}</span>
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="flex flex-wrap items-center gap-2">
                          <VerdictBadge verdict={scan.verdict} />
                          <RiskLevelChip level={scan.riskLevel} score={scan.score} />
                        </span>
                        <ChevronDown
                          className={cn('size-4 text-muted-foreground transition-transform', expanded && 'rotate-180')}
                          aria-hidden="true"
                        />
                      </span>
                    </button>
                    {expanded ? (
                      <div id={`scan-card-detail-${scan.id}`} className="px-4 pb-4">
                        <ScanDetail scan={scan} onRemove={() => handleRemove(scan.id)} />
                      </div>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </Card>
    </div>
  )
}
