
'use client'

import dynamic from 'next/dynamic'
import { useEffect, useMemo, useState } from 'react'
import { LoaderCircle, MapPin, Radar, X } from 'lucide-react'

import { INDIA_CYBERCRIME_STATS } from '@/lib/india-cybercrime-stats'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { PageHeader } from '@/components/shared/page-header'
import { StatCard } from '@/components/shared/stat-card'
import type { StateMapItem } from './map-canvas'

interface ScamReport {
  id: number
  state: string
  category: string
  amount_lost: number | null
  description: string | null
  report_date: string
}

const MapCanvas = dynamic(() => import('./map-canvas'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[380px] flex-col items-center justify-center gap-2 text-muted-foreground">
      <LoaderCircle className="size-5 animate-spin text-primary" />
      <span className="font-mono text-xs uppercase">Loading India map...</span>
    </div>
  ),
})

export function ScamMap() {
  const [reports, setReports] = useState<ScamReport[]>([])
  const [loadingReports, setLoadingReports] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)
  const [selectedState, setSelectedState] = useState<string | null>(null)
  const [hoveredState, setHoveredState] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadReports() {
      try {
        setLoadingReports(true)
        setApiError(null)

        const response = await fetch('http://127.0.0.1:8000/reports/', {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`Backend returned status ${response.status}`)
        }

        const data = (await response.json()) as ScamReport[]
        setReports(data)
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return

        setApiError(
          error instanceof Error ? error.message : 'Could not load reports.',
        )
      } finally {
        if (!controller.signal.aborted) {
          setLoadingReports(false)
        }
      }
    }

    loadReports()

    return () => controller.abort()
  }, [])

  const states = useMemo<StateMapItem[]>(() => {
    const reportCounts = new Map<string, number>()

    reports.forEach((report) => {
      const key = report.state.trim().toLowerCase()
      reportCounts.set(key, (reportCounts.get(key) ?? 0) + 1)
    })

    return INDIA_CYBERCRIME_STATS.map((item) => ({
      state: item.state,
      officialCases: item.cases2024,
      userReports: reportCounts.get(item.state.toLowerCase()) ?? 0,
    }))
  }, [reports])

  const totalOfficialCases = states.reduce(
    (sum, item) => sum + item.officialCases,
    0,
  )

  const totalUserReports = states.reduce(
    (sum, item) => sum + item.userReports,
    0,
  )

  const topOfficialState = [...states].sort(
    (a, b) => b.officialCases - a.officialCases,
  )[0]

  const selected = selectedState
    ? states.find((item) => item.state === selectedState) ?? null
    : null

  const rankedStates = [...states]
    .sort((a, b) => b.officialCases - a.officialCases)
    .slice(0, 6)

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <PageHeader
        eyebrow="India Intelligence"
        title="India Scam Alert Map"
        description="Explore official NCRB cybercrime statistics and community-submitted ScamShield reports across Indian states and union territories."
        actions={<Badge tone="cyan">India ┬╖ 36 States & UTs</Badge>}
      />

      <section
        aria-label="India cybercrime statistics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Official cybercrime cases"
          value={totalOfficialCases.toLocaleString('en-IN')}
          hint="NCRB registered cases ┬╖ 2024"
          icon={Radar}
          tone="primary"
        />

        <StatCard
          label="ScamShield reports"
          value={totalUserReports.toLocaleString('en-IN')}
          hint={loadingReports ? 'Loading community reports...' : 'User-submitted reports'}
          icon={MapPin}
          tone="cyan"
        />

        <StatCard
          label="States and UTs"
          value={states.length}
          hint="Across India"
          icon={MapPin}
          tone="primary"
        />

        <StatCard
          label="Highest official count"
          value={topOfficialState?.state ?? 'ΓÇö'}
          hint={`${topOfficialState?.officialCases?.toLocaleString('en-IN') ?? 0} registered cases in 2024`}
          icon={Radar}
          tone="warning"
        />
      </section>

      {apiError ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          Could not load live ScamShield reports: {apiError}.
          Make sure the backend is running.
        </div>
      ) : null}

      <div className="grid items-start gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle>India state-wise map</CardTitle>
            <CardDescription>
              Select a state or union territory to view its official
              cybercrime cases and ScamShield reports.
            </CardDescription>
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
                states={states}
                selectedState={selectedState}
                hoveredState={hoveredState}
                onHover={setHoveredState}
                onSelect={setSelectedState}
              />

              <div className="flex flex-wrap gap-4 border-t border-border/60 px-5 py-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-primary" />
                  Selected state
                </span>
                <span>Hover or select a state for details</span>
              </div>
            </div>

            {selected ? (
              <div className="border-t border-border/60 px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-primary">
                      Selected state / UT
                    </p>
                    <h3 className="mt-1 text-lg font-semibold">
                      {selected.state}
                    </h3>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Clear selected state"
                    onClick={() => setSelectedState(null)}
                  >
                    <X className="size-4" />
                  </Button>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border/60 bg-secondary/30 p-3">
                    <p className="text-xs text-muted-foreground">
                      NCRB registered cases ┬╖ 2024
                    </p>
                    <p className="mt-1 font-mono text-xl font-semibold">
                      {(selected.officialCases ?? 0).toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border/60 bg-secondary/30 p-3">
                    <p className="text-xs text-muted-foreground">
                      ScamShield user reports
                    </p>
                    <p className="mt-1 font-mono text-xl font-semibold">
                      {selected.userReports.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Highest official case counts</CardTitle>
              <CardDescription>
                NCRB registered cybercrime cases by state/UT in 2024.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-2">
              <ol className="flex flex-col gap-1">
                {rankedStates.map((item, index) => {
                  const active = selectedState === item.state

                  return (
                    <li key={item.state}>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedState(active ? null : item.state)
                        }
                        aria-pressed={active}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-3 text-left transition-colors ${
                          active
                            ? 'border-primary/40 bg-primary/10'
                            : 'border-transparent hover:bg-secondary/60'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <span className="font-mono text-xs text-muted-foreground">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="truncate text-sm">
                            {item.state}
                          </span>
                        </span>

                        <span className="shrink-0 font-mono text-xs">
                          {(item.officialCases ?? 0).toLocaleString('en-IN')}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Data sources</CardTitle>
              <CardDescription>
                Two separate sources are displayed on this map.
              </CardDescription>
            </CardHeader>

            <CardContent className="flex flex-col gap-3 text-sm">
              <div>
                <p className="font-medium">Official government statistics</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  NCRB registered cybercrime cases, 2024. These are police
                  records, not ScamShield submissions.
                </p>
              </div>

              <div className="border-t border-border/60 pt-3">
                <p className="font-medium">ScamShield community reports</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Reports submitted by users and stored in the ScamShield
                  backend. These are separate from official NCRB figures.
                </p>
              </div>

              {loadingReports ? (
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <LoaderCircle className="size-3 animate-spin" />
                  Updating community reports...
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {totalUserReports} community reports loaded.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
