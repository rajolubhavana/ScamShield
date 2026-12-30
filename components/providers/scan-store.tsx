'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { buildDemoScans, DEFAULT_SETTINGS } from '@/lib/demo-data'
import { truncate } from '@/lib/format'
import type { AnalysisResult, AppSettings, MessageSource, ScanRecord, ScanType } from '@/lib/types'

const SCANS_KEY = 'scamshield.scans.v1'
const SETTINGS_KEY = 'scamshield.settings.v1'
const MAX_SCANS = 200

interface AddScanInput {
  type: ScanType
  result: AnalysisResult
  preview: string
  source?: MessageSource
}

interface ScanStoreValue {
  hydrated: boolean
  scans: ScanRecord[]
  settings: AppSettings
  addScan: (input: AddScanInput) => ScanRecord
  removeScan: (id: string) => void
  clearScans: () => void
  restoreDemoData: () => void
  updateSettings: (next: AppSettings) => void
}

const ScanStoreContext = createContext<ScanStoreValue | null>(null)

function isScanRecord(value: unknown): value is ScanRecord {
  if (!value || typeof value !== 'object') return false
  const record = value as Partial<ScanRecord>
  return (
    typeof record.id === 'string' &&
    typeof record.preview === 'string' &&
    typeof record.createdAt === 'string' &&
    typeof record.score === 'number' &&
    typeof record.classification === 'string' &&
    ['message', 'screenshot', 'qr', 'url'].includes(record.type as string) &&
    ['safe', 'suspicious', 'malicious'].includes(record.verdict as string) &&
    ['low', 'medium', 'high'].includes(record.riskLevel as string)
  )
}

function mergeSettings(stored: unknown): AppSettings {
  if (!stored || typeof stored !== 'object') return DEFAULT_SETTINGS
  const candidate = stored as Partial<AppSettings>
  return {
    profile: {
      name: typeof candidate.profile?.name === 'string' && candidate.profile.name.trim() ? candidate.profile.name : DEFAULT_SETTINGS.profile.name,
      email: typeof candidate.profile?.email === 'string' ? candidate.profile.email : DEFAULT_SETTINGS.profile.email,
      role: typeof candidate.profile?.role === 'string' ? candidate.profile.role : DEFAULT_SETTINGS.profile.role,
    },
    preferences: {
      autoSaveScans:
        typeof candidate.preferences?.autoSaveScans === 'boolean'
          ? candidate.preferences.autoSaveScans
          : DEFAULT_SETTINGS.preferences.autoSaveScans,
      emailAlerts:
        typeof candidate.preferences?.emailAlerts === 'boolean'
          ? candidate.preferences.emailAlerts
          : DEFAULT_SETTINGS.preferences.emailAlerts,
      showDemoBanners:
        typeof candidate.preferences?.showDemoBanners === 'boolean'
          ? candidate.preferences.showDemoBanners
          : DEFAULT_SETTINGS.preferences.showDemoBanners,
    },
  }
}

function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `scan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function ScanStoreProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false)
  const [scans, setScans] = useState<ScanRecord[]>([])
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)

  useEffect(() => {
    let storedScans: ScanRecord[] | null = null
    try {
      const raw = window.localStorage.getItem(SCANS_KEY)
      if (raw) {
        const parsed: unknown = JSON.parse(raw)
        if (Array.isArray(parsed)) storedScans = parsed.filter(isScanRecord)
      }
    } catch {
      storedScans = null
    }
    setScans(storedScans ?? buildDemoScans())

    try {
      const rawSettings = window.localStorage.getItem(SETTINGS_KEY)
      if (rawSettings) setSettings(mergeSettings(JSON.parse(rawSettings)))
    } catch {
      setSettings(DEFAULT_SETTINGS)
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(SCANS_KEY, JSON.stringify(scans))
    } catch {
      // Storage can be unavailable (private browsing or quota); the session still works in memory.
    }
  }, [scans, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch {
      // Ignore storage write failures.
    }
  }, [settings, hydrated])

  const addScan = useCallback((input: AddScanInput): ScanRecord => {
    const record: ScanRecord = {
      id: createId(),
      type: input.type,
      preview: truncate(input.preview, 120),
      source: input.source,
      verdict: input.result.verdict,
      riskLevel: input.result.riskLevel,
      score: input.result.score,
      classification: input.result.classification,
      createdAt: input.result.analyzedAt || new Date().toISOString(),
      engine: input.result.engine,
      summary: input.result.summary,
      indicators: input.result.indicators.slice(0, 8),
    }
    setScans((previous) => [record, ...previous].slice(0, MAX_SCANS))
    return record
  }, [])

  const removeScan = useCallback((id: string) => {
    setScans((previous) => previous.filter((scan) => scan.id !== id))
  }, [])

  const clearScans = useCallback(() => {
    setScans([])
  }, [])

  const restoreDemoData = useCallback(() => {
    setScans(buildDemoScans())
  }, [])

  const updateSettings = useCallback((next: AppSettings) => {
    setSettings(next)
  }, [])

  const value = useMemo<ScanStoreValue>(
    () => ({ hydrated, scans, settings, addScan, removeScan, clearScans, restoreDemoData, updateSettings }),
    [hydrated, scans, settings, addScan, removeScan, clearScans, restoreDemoData, updateSettings],
  )

  return <ScanStoreContext.Provider value={value}>{children}</ScanStoreContext.Provider>
}

export function useScanStore(): ScanStoreValue {
  const context = useContext(ScanStoreContext)
  if (!context) throw new Error('useScanStore must be used inside ScanStoreProvider')
  return context
}
