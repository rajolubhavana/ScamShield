import {
  Check,
  CheckCircle2,
  CircleX,
  History,
  ShieldCheck,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardFooter } from '@/components/ui/card'
import { formatDateTime, RISK_META, VERDICT_META } from '@/lib/format'
import type {
  AnalysisResult,
  CheckStatus,
  Indicator,
  ModelFeature,
  UrlCheck,
} from '@/lib/types'
import { cn } from '@/lib/utils'
import { ScoreGauge } from './score-gauge'
import { VerdictBadge } from './verdict-badge'

const CHECK_META: Record<CheckStatus, { icon: LucideIcon; iconClass: string; label: string; textClass: string }> = {
  pass: { icon: CheckCircle2, iconClass: 'text-primary', label: 'Pass', textClass: 'text-primary' },
  warn: { icon: TriangleAlert, iconClass: 'text-warning', label: 'Warn', textClass: 'text-warning' },
  fail: { icon: CircleX, iconClass: 'text-destructive', label: 'Fail', textClass: 'text-destructive' },
}

function weightColor(weight: number) {
  if (weight >= 18) return 'var(--destructive)'
  if (weight >= 12) return 'var(--warning)'
  return 'var(--cyan)'
}

function IndicatorsList({ indicators }: { indicators: Indicator[] }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-semibold">Detected indicators</h4>
        <span className="font-mono text-[11px] text-muted-foreground">{indicators.length} matched</span>
      </div>
      {indicators.length === 0 ? (
        <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3.5">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-sm leading-relaxed text-muted-foreground">
  No individual indicators are available. The machine learning model
  classifies the overall message based on patterns learned during training.
</p>
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-border/50 overflow-hidden rounded-xl border border-border/60 bg-background/25">
          {indicators.map((indicator) => (
            <li key={indicator.id} className="flex items-start gap-3 px-3.5 py-3">
              <span
                className="mt-1.5 size-1.5 shrink-0 rounded-full"
                style={{ background: weightColor(indicator.weight) }}
                aria-hidden="true"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="text-sm leading-snug font-medium">{indicator.label}</p>
                <p className="text-xs leading-relaxed break-words text-muted-foreground">{indicator.detail}</p>
              </div>
              <span className="mt-0.5 shrink-0 rounded-md border border-border/70 bg-background/50 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                +{indicator.weight}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function FeaturesList({ features }: { features: ModelFeature[] }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-semibold">
          Influential text features
        </h4>
        <span className="font-mono text-[11px] text-muted-foreground">
          {features.length} identified
        </span>
      </div>

      <ul className="flex flex-col divide-y divide-border/50 overflow-hidden rounded-xl border border-border/60 bg-background/25">
        {features.map((item, index) => (
          <li
            key={`${item.feature}-${index}`}
            className="flex items-center justify-between gap-3 px-3.5 py-3"
          >
            <span className="text-sm font-medium">
              {item.feature}
            </span>

            <span className="font-mono text-xs text-primary">
              {item.contribution.toFixed(4)}
            </span>
          </li>
        ))}
      </ul>

      <p className="text-xs leading-relaxed text-muted-foreground">
        These features contributed positively to the predicted class.
        Contribution values are not scam probabilities or confidence scores.
      </p>
    </div>
  )
}

function ChecksList({ checks }: { checks: UrlCheck[] }) {
  const flagged = checks.filter((check) => check.status !== 'pass').length
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-semibold">Security checks</h4>
        <span className="font-mono text-[11px] text-muted-foreground">
          {flagged === 0 ? 'All passed' : `${flagged} of ${checks.length} flagged`}
        </span>
      </div>
      <ul className="flex flex-col divide-y divide-border/50 overflow-hidden rounded-xl border border-border/60 bg-background/25">
        {checks.map((check) => {
          const meta = CHECK_META[check.status]
          const Icon = meta.icon
          return (
            <li key={check.id} className="flex items-start gap-3 px-3.5 py-3">
              <Icon className={cn('mt-0.5 size-4 shrink-0', meta.iconClass)} aria-hidden="true" />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="text-sm leading-snug font-medium">{check.label}</p>
                <p className="text-xs leading-relaxed break-words text-muted-foreground">{check.detail}</p>
              </div>
              <div className="mt-0.5 flex shrink-0 flex-col items-end gap-1">
                <span className={cn('font-mono text-[10px] tracking-[0.14em] uppercase', meta.textClass)}>{meta.label}</span>
                {check.status !== 'pass' ? (
                  <span className="rounded-md border border-border/70 bg-background/50 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                    +{check.weight}
                  </span>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

interface AnalysisResultPanelProps {
  result: AnalysisResult
  saved?: boolean
  onSave?: () => void
  extractedLabel?: string
  className?: string
}

export function AnalysisResultPanel({ result, saved, onSave, extractedLabel, className }: AnalysisResultPanelProps) {
  const verdictMeta = VERDICT_META[result.verdict]
  const riskMeta = RISK_META[result.riskLevel]

  return (
    <Card className={cn('@container overflow-hidden', className)} aria-live="polite">
      <div className="relative border-b border-border/60 px-5 py-6 sm:px-6">
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-px"
          style={{ background: `linear-gradient(90deg, transparent, ${verdictMeta.color}, transparent)` }}
        />
        <div className="flex flex-col items-center gap-5 text-center @md:flex-row @md:items-center @md:text-left">
          {result.score !== undefined && (
  <ScoreGauge score={result.score} riskLevel={result.riskLevel} />
)}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center justify-center gap-2 @md:justify-start">
              <VerdictBadge verdict={result.verdict} />
              <span className={cn('font-mono text-[11px] tracking-[0.14em] uppercase', riskMeta.textClass)}>
                {riskMeta.label}
              </span>
            </div>
            <h3 className="text-xl leading-tight font-semibold tracking-tight text-balance">{result.classification}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{result.summary}</p>
          </div>
        </div>
      </div>

      {extractedLabel && result.extracted ? (
        <div className="border-b border-border/60 px-5 py-4 sm:px-6">
          <p className="mb-2 font-mono text-[10px] tracking-[0.2em] text-muted-foreground uppercase">{extractedLabel}</p>
          <p className="max-h-28 overflow-y-auto rounded-xl border border-border/60 bg-background/50 px-3.5 py-3 font-mono text-xs leading-relaxed break-words text-foreground/90">
            {result.extracted}
          </p>
        </div>
      ) : null}

      <div className="grid gap-0 divide-y divide-border/60 @3xl:grid-cols-[1.1fr_0.9fr] @3xl:divide-x @3xl:divide-y-0">
        <section className="px-5 py-5 sm:px-6" aria-label={result.checks ? 'Security checks' : 'Detected indicators'}>
{result.features && result.features.length > 0 ? (
  <FeaturesList features={result.features} />
) : result.checks ? (
  <ChecksList checks={result.checks} />
) : (
  <IndicatorsList indicators={result.indicators} />
)}        </section>
        <section className="px-5 py-5 sm:px-6" aria-label="Recommended next steps">
          <h4 className="text-sm font-semibold">Recommended next steps</h4>
          <ol className="mt-3 flex flex-col gap-2.5">
            {result.recommendations.map((recommendation, index) => (
              <li key={recommendation} className="flex items-start gap-3">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/10 font-mono text-[10px] text-primary">
                  {index + 1}
                </span>
                <span className="text-sm leading-relaxed text-muted-foreground text-pretty">{recommendation}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <CardFooter className="flex-wrap justify-between gap-x-3 gap-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-cyan" aria-hidden="true" />
            {result.engine === 'fastapi' ? 'FastAPI backend' : 'Demo rule engine'}
          </span>
          <span aria-hidden="true" className="text-border">
            /
          </span>
          <time dateTime={result.analyzedAt}>{formatDateTime(result.analyzedAt)}</time>
        </div>
        {saved ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
            <Check className="size-3.5" aria-hidden="true" />
            Saved to history
          </span>
        ) : onSave ? (
          <Button type="button" variant="outline" size="sm" onClick={onSave}>
            <History className="size-3.5" aria-hidden="true" />
            Save to history
          </Button>
        ) : null}
      </CardFooter>
    </Card>
  )
}
