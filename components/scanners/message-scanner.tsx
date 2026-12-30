'use client'

import { IS_BACKEND_CONFIGURED } from '@/lib/api'
import { useState } from 'react'
import { LoaderCircle, Mail, MessageCircle, ScanSearch, Smartphone, Sparkles, Trash2, type LucideIcon } from 'lucide-react'
import { useAnalysis } from '@/hooks/use-analysis'
import { MESSAGE_SAMPLES, type MessageSample } from '@/lib/demo-data'
import type { MessageSource } from '@/lib/types'
import { cn } from '@/lib/utils'
import { AnalysisResultPanel } from '@/components/shared/analysis-result-panel'
import { DemoNotice } from '@/components/shared/demo-notice'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState, ErrorState, ResultSkeleton } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/input'

const SOURCES: { id: MessageSource; label: string; icon: LucideIcon }[] = [
  { id: 'sms', label: 'SMS', icon: Smartphone },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { id: 'email', label: 'Email', icon: Mail },
]

export function MessageScanner() {
  const [source, setSource] = useState<MessageSource>('sms')
  const [text, setText] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const { result, status, error, saved, isLoading, run, retry, save, reset } = useAnalysis()

  const clearResultIfSettled = () => {
    if (status === 'success' || status === 'error') reset()
  }

  const handleTextChange = (value: string) => {
    setText(value)
    if (fieldError) setFieldError(null)
    clearResultIfSettled()
  }

  const handleSourceChange = (next: MessageSource) => {
    setSource(next)
    clearResultIfSettled()
  }

  const loadSample = (sample: MessageSample) => {
    setSource(sample.source)
    setText(sample.text)
    setFieldError(null)
    reset()
  }

  const handleClear = () => {
    setText('')
    setFieldError(null)
    reset()
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (text.trim().length < 8) {
      setFieldError('Paste the message you want checked — it needs at least a few words.')
      return
    }
    setFieldError(null)
    void run({ kind: 'message', text, preview: text, source })
  }

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <PageHeader
        eyebrow="Scan"
        title="Message Scanner"
description="Paste an SMS, WhatsApp or email message to classify it using our trained machine learning model and receive safety recommendations."      />
      {!IS_BACKEND_CONFIGURED && <DemoNotice />}

      <div className="grid items-start gap-5 lg:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <CardHeader>
            <CardTitle>Message to analyse</CardTitle>
            <CardDescription>Choose where the message came from, then paste its full text — including any links.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
              <div role="radiogroup" aria-label="Message source" className="flex flex-wrap gap-2">
                {SOURCES.map((option) => {
                  const Icon = option.icon
                  const active = source === option.id
                  return (
                    <label
                      key={option.id}
                      className={cn(
                        'flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-sm transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-primary/30',
                        active
                          ? 'border-primary/50 bg-primary/10 text-primary'
                          : 'border-border/80 bg-background/40 text-muted-foreground hover:border-primary/30 hover:text-foreground',
                        isLoading && 'cursor-not-allowed opacity-60',
                      )}
                    >
                      <input
                        type="radio"
                        name="message-source"
                        value={option.id}
                        checked={active}
                        disabled={isLoading}
                        onChange={() => handleSourceChange(option.id)}
                        className="sr-only"
                      />
                      <Icon className="size-4" aria-hidden="true" />
                      {option.label}
                    </label>
                  )
                })}
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="message-text" className="text-xs font-medium text-muted-foreground">
                    Message text
                  </label>
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{text.length} chars</span>
                </div>
                <Textarea
                  id="message-text"
                  value={text}
                  onChange={(event) => handleTextChange(event.target.value)}
                  placeholder="e.g. “Dear customer, your parcel is on hold. Pay a $1.99 fee within 24 hours…”"
                  className="min-h-[220px]"
                  disabled={isLoading}
                  aria-invalid={fieldError ? true : undefined}
                  aria-describedby={fieldError ? 'message-text-error' : 'message-text-hint'}
                />
                {fieldError ? (
                  <p id="message-text-error" role="alert" className="text-xs text-destructive">
                    {fieldError}
                  </p>
                ) : (
                  <p id="message-text-hint" className="text-xs leading-relaxed text-muted-foreground">
Paste the complete message, including any links, for machine learning classification.                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
<p className="text-xs font-medium text-muted-foreground">Try an example message</p>
                <div className="flex flex-wrap gap-2">
                  {MESSAGE_SAMPLES.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => loadSample(sample)}
                      disabled={isLoading}
                      className="rounded-full border border-border/80 bg-secondary/50 px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:ring-3 focus-visible:ring-primary/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button type="submit" size="lg" className="px-4" disabled={isLoading}>
                  {isLoading ? (
                    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="size-4" aria-hidden="true" />
                  )}
                  {isLoading ? 'Analysing…' : 'Analyse message'}
                </Button>
                <Button type="button" variant="ghost" size="lg" onClick={handleClear} disabled={isLoading || (!text && status === 'idle')}>
                  <Trash2 className="size-4" aria-hidden="true" />
                  Clear
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          {status === 'idle' && !result ? (
            <EmptyState
              icon={ScanSearch}
              title="Your analysis will appear here"
description="Run the scanner to get an ML classification, risk level and practical safety recommendations."              className="py-14"
            />
          ) : null}
          {isLoading ? <ResultSkeleton label="Scanning message…" /> : null}
          {status === 'error' && error ? <ErrorState title="Analysis failed" message={error} onRetry={retry} /> : null}
          {result && status === 'success' ? (
            <AnalysisResultPanel result={result} saved={saved} onSave={save} extractedLabel="Message analysed" />
          ) : null}
        </div>
      </div>
    </div>
  )
}
