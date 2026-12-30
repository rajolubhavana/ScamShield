'use client'

import { useCallback, useRef, useState } from 'react'
import { AnalysisError, analyze } from '@/lib/api'
import { useScanStore } from '@/components/providers/scan-store'
import type { AnalysisResult, MessageSource, ScanType } from '@/lib/types'

export interface AnalyzeRunInput {
  kind: ScanType
  text: string
  preview?: string
  source?: MessageSource
}

type AnalysisStatus = 'idle' | 'loading' | 'success' | 'error'

export function useAnalysis() {
  const { addScan, settings } = useScanStore()
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [status, setStatus] = useState<AnalysisStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const requestRef = useRef(0)
  const lastInput = useRef<AnalyzeRunInput | null>(null)

  const run = useCallback(
    async (input: AnalyzeRunInput) => {
      const requestId = ++requestRef.current
      lastInput.current = input
      setStatus('loading')
      setError(null)
      setSaved(false)
      try {
        const next = await analyze({ kind: input.kind, text: input.text, source: input.source })
        if (requestId !== requestRef.current) return
        setResult(next)
        setStatus('success')
        if (settings.preferences.autoSaveScans) {
          addScan({
            type: input.kind,
            result: next,
            preview: input.preview ?? next.extracted ?? input.text,
            source: input.source,
          })
          setSaved(true)
        }
      } catch (caught) {
        if (requestId !== requestRef.current) return
        setResult(null)
        setStatus('error')
        setError(
          caught instanceof AnalysisError
            ? caught.message
            : 'The analysis could not be completed. Please check your connection and try again.',
        )
      }
    },
    [addScan, settings.preferences.autoSaveScans],
  )

  const retry = useCallback(() => {
    if (lastInput.current) void run(lastInput.current)
  }, [run])

  const save = useCallback(() => {
    if (!result) return
    const last = lastInput.current
    addScan({
      type: result.kind,
      result,
      preview: last?.preview ?? result.extracted ?? last?.text ?? '',
      source: result.source ?? last?.source,
    })
    setSaved(true)
  }, [addScan, result])

  const reset = useCallback(() => {
    requestRef.current += 1
    lastInput.current = null
    setResult(null)
    setStatus('idle')
    setError(null)
    setSaved(false)
  }, [])

  return {
    result,
    status,
    error,
    saved,
    isLoading: status === 'loading',
    run,
    retry,
    save,
    reset,
  }
}
