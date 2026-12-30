'use client'

import dynamic from 'next/dynamic'
import { useMemo, useState } from 'react'
import { LoaderCircle, MapPin, Radar, TrendingDown, TrendingUp, X } from 'lucide-react'
import {
  HOTSPOTS,
  SCAM_CATEGORIES,
  categoryMeta,
  dominantCategory,
  hotspotTotal,
  type Hotspot,
  type ScamCategoryId,
} from '@/lib/demo-data'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DemoNotice } from '@/components/shared/demo-notice'
import { PageHeader } from '@/components/shared/page-header'
import { StatCard } from '@/components/shared/stat-card'
import type { MapMarker } from './map-canvas'
import { cn } from '@/lib/utils'

const MapCanvas = dynamic(() => import('./map-canvas'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[300px] flex-col items-center justify-center gap-2 text-muted-foreground sm:h-[380px]">
      <LoaderCircle className="size-5 animate-spin text-primary" aria-hidden="true" />
      <span className="font-mono text-[11px] tracking-[0.16em] uppercase">Loading map…</span>
    </div>
  ),
})

type CategoryFilter = 'all' | ScamCategoryId

const CATEGORY_TOTALS = SCAM_CATEGORIES.map((category) => ({
  ...category,
  total: HOTSPOTS.reduce((sum, hotspot) => sum + hotspot.reports[category.id], 0),
}))

const MAP_DEMO_NOTE =
  'Hotspot locations, report counts and trends are fictional demonstration data generated for this interface — they are not real incident intelligence.'

function TrendPill({ trend }: { trend: number }) {
  const rising = trend >= 0
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] tabular-nums',
        rising ? 'border-destructive/30 bg-destructive/10 text-destructive' : 'border-primary/30 bg-primary/10 text-primary',
      )}
    >
      {rising ? <TrendingUp className="size-3" aria-hidden="true" /> : <TrendingDown className="size-3" aria-hidden="true" />}
      {rising ? '+' : ''}
      {trend}%
    </span>
  )
}

export function ScamMap() {
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const view = useMemo(() => {
    const valueFor = (hotspot: Hotspot) => hotspotTotal(hotspot, category)
    const entries = HOTSPOTS.map((hotspot) => ({ hotspot, value: valueFor(hotspot) }))
      .filter((entry) => entry.value > 0)
      .sort((a, b) => b.value - a.value)
    const maxValue = entries[0]?.value ?? 1
    const markers: MapMarker[] = entries.map(({ hotspot, value }, index) => {
      const catId = category === 'all' ? dominantCategory(hotspot) : category
      return {
        id: hotspot.id,
        city: hotspot.city,
        country: hotspot.country,
        coordinates: hotspot.coordinates,
        value,
        color: categoryMeta(catId).colorVar,
        radius: 4 + Math.sqrt(value / maxValue) * 9.5,
        rank: index,
      }
    })
    const totalReports = entries.reduce((sum, entry) => sum + entry.value, 0)
    const fastestRising = [...entries].sort((a, b) => b.hotspot.trend - a.hotspot.trend)[0]
    return { entries, markers, totalReports, top: entries[0], fastestRising }
  }, [category])

  const selected = selectedId ? HOTSPOTS.find((hotspot) => hotspot.id === selectedId) ?? null : null
  const activeOverlayId = hoveredId ?? selectedId
  const overlay = activeOverlayId ? HOTSPOTS.find((hotspot) => hotspot.id === activeOverlayId) ?? null : null
  const overlayValue = overlay ? hotspotTotal(overlay, category) : 0
  const overlayCategory = overlay ? (category === 'all' ? dominantCategory(overlay) : category) : 'phishing'

  const topCategory = [...CATEGORY_TOTALS].sort((a, b) => b.total - a.total)[0]

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <PageHeader
        eyebrow="Intelligence"
        title="Scam Alert Map"
        description="Explore where different scam categories are being reported most. Filter by category to see regional hotspots, report volumes and week-over-week movement."
        actions={<Badge tone="cyan">Demonstration dataset</Badge>}
      />

      <DemoNotice text={MAP_DEMO_NOTE} />

      <section aria-label="Report statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Reports in view"
          value={view.totalReports.toLocaleString('en-US')}
          hint={category === 'all' ? 'Across all five scam categories' : `Filtered to ${categoryMeta(category).label.toLowerCase()}`}
          icon={Radar}
          tone="primary"
        />
        <StatCard
          label="Active hotspots"
          value={view.entries.length}
          hint="Cities with at least one report in this view"
          icon={MapPin}
          tone="cyan"
        />
        <StatCard
          label="Top hotspot"
          value={view.top?.hotspot.city ?? '—'}
          hint={view.top ? `${view.top.value} reports · ${view.top.hotspot.country}` : 'No reports in this view'}
          icon={MapPin}
          tone="warning"
        />
        <StatCard
          label="Fastest rising"
          value={view.fastestRising?.hotspot.city ?? '—'}
          hint={
            view.fastestRising
              ? `${view.fastestRising.hotspot.trend >= 0 ? '+' : ''}${view.fastestRising.hotspot.trend}% week over week`
              : 'No trend data'
          }
          icon={TrendingUp}
          tone="destructive"
        />
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader className="flex-row items-start justify-between gap-3 pb-2">
            <div className="flex flex-col gap-1.5">
              <CardTitle>Global hotspot map</CardTitle>
              <CardDescription>
                Marker size shows report volume{category === 'all' ? '' : ` for ${categoryMeta(category).label.toLowerCase()}`}. Select a
                hotspot to inspect its category breakdown.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(60% 70% at 50% 45%, color-mix(in oklab, var(--primary) 7%, transparent), transparent 75%)',
                }}
              />
              <MapCanvas
                markers={view.markers}
                selectedId={selectedId}
                hoveredId={hoveredId}
                onHover={setHoveredId}
                onSelect={setSelectedId}
              />

              {overlay ? (
                <div className="pointer-events-none absolute top-3 left-3 flex max-w-[calc(100%-1.5rem)] items-start gap-2.5 rounded-xl border border-border/70 bg-card/90 px-3.5 py-2.5 shadow-lg backdrop-blur-sm">
                  <span
                    className="mt-1 size-2 shrink-0 rounded-full"
                    style={{ background: categoryMeta(overlayCategory).colorVar }}
                    aria-hidden="true"
                  />
                  <div className="flex min-w-0 flex-col">
                    <p className="truncate text-sm font-medium">
                      {overlay.city}
                      <span className="font-normal text-muted-foreground">, {overlay.country}</span>
                    </p>
                    <p className="font-mono text-[10px] tracking-[0.1em] text-muted-foreground uppercase">
                      {overlayValue} reports · {categoryMeta(overlayCategory).label}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="pointer-events-none absolute top-3 left-3 rounded-xl border border-border/60 bg-card/80 px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase backdrop-blur-sm">
                  Hover or focus a marker
                </div>
              )}
            </div>

            {selected ? (
              <div className="border-t border-border/60 px-5 py-4" aria-live="polite">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <p className="font-mono text-[10px] tracking-[0.2em] text-primary uppercase">Selected hotspot</p>
                    <p className="text-base font-semibold tracking-tight">
                      {selected.city}
                      <span className="font-normal text-muted-foreground">, {selected.country}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <TrendPill trend={selected.trend} />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Clear selected hotspot"
                      onClick={() => setSelectedId(null)}
                    >
                      <X className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground tabular-nums">{hotspotTotal(selected, category)}</span>{' '}
                  reports{category === 'all' ? ' in total' : ` for ${categoryMeta(category).label.toLowerCase()}`}
                </p>
                <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                  {SCAM_CATEGORIES.map((item) => {
                    const count = selected.reports[item.id]
                    const max = Math.max(...Object.values(selected.reports))
                    return (
                      <li key={item.id} className="flex items-center gap-3 text-xs">
                        <span className="w-28 shrink-0 truncate text-muted-foreground">{item.label}</span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                          <span
                            className={`block h-full rounded-full ${item.swatchClass}`}
                            style={{ width: `${Math.round((count / max) * 100)}%` }}
                          />
                        </span>
                        <span className="w-8 text-right font-mono text-[11px] tabular-nums text-foreground/90">{count}</span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ) : null}

            <div className="flex flex-col gap-3 border-t border-border/60 px-5 py-4">
              <ul className="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="Map legend">
                {CATEGORY_TOTALS.map((item) => (
                  <li
                    key={item.id}
                    className={cn(
                      'flex items-center gap-2 text-xs',
                      category === 'all' || category === item.id ? 'text-foreground/90' : 'text-muted-foreground/50',
                    )}
                  >
                    <span className={`size-2 rounded-full ${item.swatchClass}`} aria-hidden="true" />
                    {item.label}
                  </li>
                ))}
              </ul>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Demonstration data · 18 fictional hotspots · Weekly totals are synthetic and provided to illustrate the
                interface.
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Scam category filters</CardTitle>
              <CardDescription>Reports per category across the demonstration dataset.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-1.5 pt-2">
              <button
                type="button"
                aria-pressed={category === 'all'}
                onClick={() => setCategory('all')}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors focus-visible:ring-3 focus-visible:ring-primary/30 focus-visible:outline-none',
                  category === 'all'
                    ? 'border-primary/40 bg-primary/10 text-foreground'
                    : 'border-transparent text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
                )}
              >
                <span className="flex items-center gap-2.5">
                  <span className="flex size-4 items-center justify-center rounded-full border border-primary/50 bg-primary/25" aria-hidden="true">
                    <span className="size-1.5 rounded-full bg-primary" />
                  </span>
                  All categories
                </span>
                <span className="font-mono text-xs tabular-nums">{HOTSPOTS.reduce((sum, h) => sum + hotspotTotal(h, 'all'), 0).toLocaleString('en-US')}</span>
              </button>
              {CATEGORY_TOTALS.map((item) => {
                const active = category === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(item.id)}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors focus-visible:ring-3 focus-visible:ring-primary/30 focus-visible:outline-none',
                      active
                        ? 'border-primary/40 bg-primary/10 text-foreground'
                        : 'border-transparent text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className={`size-2.5 rounded-full ${item.swatchClass}`} aria-hidden="true" />
                      {item.label}
                    </span>
                    <span className="flex items-center gap-2 font-mono text-xs tabular-nums">
                      {item.total.toLocaleString('en-US')}
                      {item.id === topCategory.id ? (
                        <span className="rounded-md border border-cyan/30 bg-cyan/10 px-1.5 py-0.5 text-[9px] tracking-wider text-cyan uppercase">
                          Top
                        </span>
                      ) : null}
                    </span>
                  </button>
                )
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Top hotspots</CardTitle>
              <CardDescription>
                Ranked by reports {category === 'all' ? 'across all categories' : `for ${categoryMeta(category).label.toLowerCase()}`}.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-2">
              <ol className="flex flex-col gap-1">
                {view.entries.slice(0, 6).map(({ hotspot, value }, index) => {
                  const isActive = selectedId === hotspot.id
                  const width = Math.round((value / (view.entries[0]?.value ?? 1)) * 100)
                  const dominant = category === 'all' ? dominantCategory(hotspot) : category
                  return (
                    <li key={hotspot.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(isActive ? null : hotspot.id)}
                        aria-pressed={isActive}
                        onMouseEnter={() => setHoveredId(hotspot.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        className={cn(
                          'flex w-full flex-col gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:ring-3 focus-visible:ring-primary/30 focus-visible:outline-none',
                          isActive
                            ? 'border-primary/40 bg-primary/10'
                            : 'border-transparent hover:bg-secondary/60',
                        )}
                      >
                        <span className="flex items-center justify-between gap-3">
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span className="font-mono text-[10px] text-muted-foreground tabular-nums">{String(index + 1).padStart(2, '0')}</span>
                            <span className="truncate text-sm text-foreground/90">{hotspot.city}</span>
                            <span className="hidden truncate text-xs text-muted-foreground sm:inline">{hotspot.country}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2">
                            <span className="font-mono text-xs tabular-nums text-foreground/90">{value}</span>
                            <TrendPill trend={hotspot.trend} />
                          </span>
                        </span>
                        <span className="flex items-center gap-2 pl-7" aria-hidden="true">
                          <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                            <span
                              className="block h-full rounded-full"
                              style={{ width: `${width}%`, background: categoryMeta(dominant).colorVar }}
                            />
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
