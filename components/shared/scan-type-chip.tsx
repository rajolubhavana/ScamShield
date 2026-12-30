import { Link2, MessageSquareText, QrCode, ScanText, type LucideIcon } from 'lucide-react'
import type { ScanType } from '@/lib/types'
import { cn } from '@/lib/utils'

export const SCAN_TYPE_META: Record<
  ScanType,
  { label: string; icon: LucideIcon; iconClass: string; chipClass: string }
> = {
  message: {
    label: 'Message',
    icon: MessageSquareText,
    iconClass: 'text-primary',
    chipClass: 'border-primary/25 bg-primary/10',
  },
  screenshot: {
    label: 'Screenshot',
    icon: ScanText,
    iconClass: 'text-cyan',
    chipClass: 'border-cyan/25 bg-cyan/10',
  },
  qr: {
    label: 'QR code',
    icon: QrCode,
    iconClass: 'text-chart-5',
    chipClass: 'border-chart-5/30 bg-chart-5/10',
  },
  url: {
    label: 'URL',
    icon: Link2,
    iconClass: 'text-foreground/80',
    chipClass: 'border-border/80 bg-secondary/70',
  },
}

export function ScanTypeChip({
  type,
  showLabel = true,
  className,
}: {
  type: ScanType
  showLabel?: boolean
  className?: string
}) {
  const meta = SCAN_TYPE_META[type]
  const Icon = meta.icon
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap',
        meta.chipClass,
        className,
      )}
    >
      <Icon className={cn('size-3.5', meta.iconClass)} aria-hidden="true" />
      {showLabel ? meta.label : <span className="sr-only">{meta.label}</span>}
    </span>
  )
}
