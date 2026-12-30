'use client'

import { useState } from 'react'
import { Link2, LoaderCircle, ScanSearch, Sparkles, Trash2 } from 'lucide-react'
import { useAnalysis } from '@/hooks/use-analysis'
import { URL_SAMPLES } from '@/lib/demo-data'
import { AnalysisResultPanel } from '@/components/shared/analysis-result-panel'
import { DemoNotice } from '@/components/shared/demo-notice'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState, ErrorState, ResultSkeleton } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

export function UrlChecker() {
  const [url, setUrl] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const { result, status, error, saved, isLoading, run, retry, save, reset } = useAnalysis()

  const handleChange = (value: string) => {
    setUrl(value)
    if (fieldError) setFieldError(null)
    if (status === 'success' || status === 'error') reset()
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = url.trim()
    if (!trimmed) {
      setFieldError('Enter a URL to check.')
      return
    }
    setFieldError(null)
    void run({ kind: 'url', text: trimmed, preview: trimmed })
  }

  const handleSample = (sampleUrl: string) => {
    setUrl(sampleUrl)
    setFieldError(null)
    reset()
  }

  const handleClear = () => {
    setUrl('')
    setFieldError(null)
    reset()
  }

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <PageHeader
        eyebrow="Scan"
        title="URL Checker"
        description="Paste a link to inspect the address itself — encryption, domain structure, shorteners, lure words and brand lookalikes — for technical red flags."
      />
      <DemoNotice />

      <Card>
        <CardHeader>
          <CardTitle>Web address to check</CardTitle>
          <CardDescription>
            We assume <span className="font-mono text-foreground/80">https://</span> when you leave the scheme out. Only
            the visible address is checked — the link is never opened.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-start" noValidate>
            <div className="flex flex-1 flex-col gap-1.5">
              <label htmlFor="url-input" className="sr-only">
                Web address
              </label>
              <div className="relative">
                <Link2
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="url-input"
                  type="text"
                  inputMode="url"
                  autoComplete="off"
                  spellCheck={false}
                  value={url}
                  onChange={(event) => handleChange(event.target.value)}
                  placeholder="https://example.com/login"
                  className="h-11 pl-10 font-mono text-[13px]"
                  disabled={isLoading}
                  aria-invalid={fieldError ? true : undefined}
                  aria-describedby={fieldError ? 'url-input-error' : undefined}
                />
              </div>
              {fieldError ? (
                <p id="url-input-error" role="alert" className="text-xs text-destructive">
                  {fieldError}
                </p>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <Button type="submit" size="lg" className="h-11 px-4" disabled={isLoading}>
                {isLoading ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="size-4" aria-hidden="true" />
                )}
                {isLoading ? 'Analysing…' : 'Analyse URL'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="lg"
                className="h-11"
                onClick={handleClear}
                disabled={isLoading || (!url && status === 'idle')}
                aria-label="Clear URL"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Try a demonstration URL:</span>
            {URL_SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleSample(sample.url)}
                disabled={isLoading}
                className="rounded-full border border-border/80 bg-secondary/50 px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:ring-3 focus-visible:ring-primary/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4">
        {status === 'idle' && !result ? (
          <EmptyState
            icon={ScanSearch}
            title="No address analysed yet"
            description="Enter a URL or pick a demonstration link above. You'll get a verdict, a 0–100 risk score and a full pass / warn / fail breakdown of 14 security checks."
            className="py-12"
          />
        ) : null}
        {isLoading ? <ResultSkeleton label="Checking address structure and domain signals…" /> : null}
        {status === 'error' && error ? <ErrorState title="Analysis failed" message={error} onRetry={retry} /> : null}
        {result && status === 'success' ? <AnalysisResultPanel result={result} saved={saved} onSave={save} /> : null}
      </div>
    </div>
  )
}
