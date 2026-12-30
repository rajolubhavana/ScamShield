import type { RiskLevel, ScanType, Verdict } from './types'

export const VERDICT_META: Record<
  Verdict,
  {
    label: string
    badgeClass: string
    dotClass: string
    textClass: string
    color: string
    softBgClass: string
  }
> = {
  safe: {
    label: 'Safe',
    badgeClass: 'border-primary/30 bg-primary/10 text-primary',
    dotClass: 'bg-primary',
    textClass: 'text-primary',
    color: 'var(--primary)',
    softBgClass: 'bg-primary',
  },
  suspicious: {
    label: 'Suspicious',
    badgeClass: 'border-warning/35 bg-warning/10 text-warning',
    dotClass: 'bg-warning',
    textClass: 'text-warning',
    color: 'var(--warning)',
    softBgClass: 'bg-warning',
  },
  malicious: {
    label: 'Malicious',
    badgeClass: 'border-destructive/35 bg-destructive/10 text-destructive',
    dotClass: 'bg-destructive',
    textClass: 'text-destructive',
    color: 'var(--destructive)',
    softBgClass: 'bg-destructive',
  },
}

export const RISK_META: Record<
  RiskLevel,
  { label: string; shortLabel: string; textClass: string; dotClass: string; color: string; badgeClass: string }
> = {
  low: {
    label: 'Low risk',
    shortLabel: 'Low',
    textClass: 'text-primary',
    dotClass: 'bg-primary',
    color: 'var(--primary)',
    badgeClass: 'border-primary/30 bg-primary/10 text-primary',
  },
  medium: {
    label: 'Medium risk',
    shortLabel: 'Medium',
    textClass: 'text-warning',
    dotClass: 'bg-warning',
    color: 'var(--warning)',
    badgeClass: 'border-warning/35 bg-warning/10 text-warning',
  },
  high: {
    label: 'High risk',
    shortLabel: 'High',
    textClass: 'text-destructive',
    dotClass: 'bg-destructive',
    color: 'var(--destructive)',
    badgeClass: 'border-destructive/35 bg-destructive/10 text-destructive',
  },
}

export const SCAN_TYPE_LABEL: Record<ScanType, string> = {
  message: 'Message',
  screenshot: 'Screenshot',
  qr: 'QR code',
  url: 'URL',
}

export const SOURCE_LABEL: Record<string, string> = {
  sms: 'SMS',
  whatsapp: 'WhatsApp',
  email: 'Email',
}

export function truncate(value: string, max = 80): string {
  const clean = value.replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean
}

export function formatRelativeTime(iso: string, now = Date.now()): string {
  const timestamp = new Date(iso).getTime()
  if (Number.isNaN(timestamp)) return 'Unknown time'
  const diff = Math.max(0, now - timestamp)
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`
  return formatShortDate(iso)
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(date)
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date)
}

export function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'SS'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value)
}
