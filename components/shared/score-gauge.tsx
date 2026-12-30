'use client'

import { useEffect, useState } from 'react'
import { RISK_META } from '@/lib/format'
import type { RiskLevel } from '@/lib/types'
import { cn } from '@/lib/utils'

const START_ANGLE = -135
const SWEEP = 270
const RADIUS = 72
const CENTER = 100

function polar(angle: number, radius: number) {
  const rad = (angle * Math.PI) / 180
  return { x: CENTER + radius * Math.sin(rad), y: CENTER - radius * Math.cos(rad) }
}

function arcPath(from: number, to: number, radius: number) {
  const start = polar(from, radius)
  const end = polar(to, radius)
  const largeArc = to - from > 180 ? 1 : 0
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}

const TICKS = Array.from({ length: 21 }, (_, index) => index * 5)

interface ScoreGaugeProps {
  score: number
  riskLevel: RiskLevel
  size?: number
  className?: string
}

export function ScoreGauge({ score, riskLevel, size = 152, className }: ScoreGaugeProps) {
  const meta = RISK_META[riskLevel]
  const clamped = Math.max(0, Math.min(100, score))
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const frame = requestAnimationFrame(() => setProgress(clamped))
    return () => cancelAnimationFrame(frame)
  }, [clamped])

  const valueEnd = START_ANGLE + SWEEP * (progress / 100)

  return (
    <div
      className={cn('relative shrink-0', className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Risk score ${clamped} out of 100 — ${meta.label}`}
    >
      <svg viewBox="0 0 200 200" className="size-full" aria-hidden="true">
        <path
          d={arcPath(START_ANGLE, START_ANGLE + SWEEP, RADIUS)}
          fill="none"
          stroke="var(--muted)"
          strokeWidth={10}
          strokeLinecap="round"
        />
        {TICKS.map((tick) => {
          const angle = START_ANGLE + SWEEP * (tick / 100)
          const major = tick % 25 === 0
          const inner = polar(angle, major ? 82 : 85)
          const outer = polar(angle, 92)
          const reached = tick <= clamped
          return (
            <line
              key={tick}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke={reached ? meta.color : 'var(--border)'}
              strokeWidth={major ? 2 : 1.2}
              strokeLinecap="round"
              opacity={reached ? 0.9 : 0.65}
            />
          )
        })}
        {clamped > 0 ? (
          <path
            d={arcPath(START_ANGLE, Math.max(valueEnd, START_ANGLE + 0.5), RADIUS)}
            fill="none"
            stroke={meta.color}
            strokeWidth={10}
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${progress} 100`}
            style={{ transition: 'stroke-dasharray 700ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        ) : null}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5">
        <span className="font-mono text-[9px] tracking-[0.22em] text-muted-foreground uppercase">Risk score</span>
        <span className="text-4xl leading-none font-semibold tracking-tight tabular-nums" style={{ color: meta.color }}>
          {Math.round(progress)}
        </span>
        <span className="font-mono text-[10px] text-muted-foreground">out of 100</span>
      </div>
    </div>
  )
}
