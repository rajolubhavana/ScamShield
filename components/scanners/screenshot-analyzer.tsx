'use client'

import { useRef, useState } from 'react'
import { LoaderCircle, ScanText, Sparkles, TriangleAlert } from 'lucide-react'
import { useAnalysis } from '@/hooks/use-analysis'
import { SCREENSHOT_SAMPLES, type ImageSample } from '@/lib/demo-data'
import { extractTextFromImageUrl } from '@/lib/ocr'
import { loadSampleImage } from '@/lib/image-utils'
import { AnalysisResultPanel } from '@/components/shared/analysis-result-panel'
import { DemoNotice } from '@/components/shared/demo-notice'
import { ImageDropzone, type UploadedImage } from '@/components/shared/image-dropzone'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState, ErrorState, ResultSkeleton } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/switch'

const OCR_STATUS_LABELS: Record<string, string> = {
  'loading tesseract core': 'Loading OCR engine',
  'initializing tesseract': 'Initialising OCR engine',
  'loading language traineddata': 'Loading English language data',
  'initializing api': 'Starting text recogniser',
  'recognizing text': 'Reading text from screenshot',
}

type ExtractPhase = 'idle' | 'extracting' | 'ready'

export function ScreenshotAnalyzer() {
  const [image, setImage] = useState<UploadedImage | null>(null)
  const [phase, setPhase] = useState<ExtractPhase>('idle')
  const [progress, setProgress] = useState(0)
  const [ocrStatus, setOcrStatus] = useState('')
  const [ocrError, setOcrError] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [analysedText, setAnalysedText] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [sampleError, setSampleError] = useState<string | null>(null)
  const extractRequestRef = useRef(0)
  const imageRef = useRef<UploadedImage | null>(null)
  const { result, status, error, saved, isLoading, run, retry, save, reset } = useAnalysis()

  const extracting = phase === 'extracting'

  const extract = async (next: UploadedImage) => {
    const requestId = ++extractRequestRef.current
    setPhase('extracting')
    setProgress(0)
    setOcrStatus('Loading OCR engine')
    setOcrError(null)
    try {
      const extracted = await extractTextFromImageUrl(next.url, ({ status: label, progress: value }) => {
        if (requestId !== extractRequestRef.current) return
        setProgress(value)
        setOcrStatus(OCR_STATUS_LABELS[label] ?? 'Extracting text')
      })
      if (requestId !== extractRequestRef.current) return
      setText(extracted)
      setAnalysedText(extracted)
      setPhase('ready')
      if (extracted.trim().length >= 3) {
        void run({ kind: 'screenshot', text: extracted, preview: extracted })
      } else {
        setOcrError('No readable text was found in that screenshot. Try a clearer image, or type the message into the box below.')
      }
    } catch {
      if (requestId !== extractRequestRef.current) return
      setPhase('ready')
      setOcrError(
        'Text extraction could not run. The OCR engine files load from a public CDN the first time you use it — check your connection, or type the message below manually.',
      )
    }
  }

  const handleImageChange = (next: UploadedImage | null) => {
    if (imageRef.current && imageRef.current.url !== next?.url) URL.revokeObjectURL(imageRef.current.url)
    imageRef.current = next
    setImage(next)
    setUploadError(null)
    setSampleError(null)
    setFieldError(null)
    setOcrError(null)
    extractRequestRef.current += 1
    setProgress(0)
    setOcrStatus('')
    reset()
    if (next) {
      setText('')
      setAnalysedText('')
      void extract(next)
    } else {
      setText('')
      setAnalysedText('')
      setPhase('idle')
    }
  }

  const handleSample = async (sample: ImageSample) => {
    setSampleError(null)
    try {
      const uploaded = await loadSampleImage(sample.src, `${sample.id}.png`)
      handleImageChange(uploaded)
    } catch {
      setSampleError('The demonstration screenshot could not be loaded. Please try uploading an image instead.')
    }
  }

  const handleReanalyse = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = text.trim()
    if (trimmed.length < 8) {
      setFieldError('Add the message text you want analysed — it needs at least a few words.')
      return
    }
    setFieldError(null)
    setAnalysedText(text)
    void run({ kind: 'screenshot', text, preview: text })
  }

  const edited = text.trim() !== analysedText.trim()
  const canReanalyse = text.trim().length > 0 && edited && !extracting && !isLoading

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <PageHeader
        eyebrow="Scan"
        title="Screenshot Analyzer"
        description="Upload a screenshot of a suspicious text, email or chat. Text is extracted with OCR in your browser, then checked by the message rules — edit the text if a character was misread."
      />
      <DemoNotice />

      <div className="grid items-start gap-5 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Screenshot</CardTitle>
              <CardDescription>PNG, JPG, WebP or GIF up to 8 MB. Text recognition runs on this device with Tesseract.js.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <ImageDropzone
                value={image}
                onChange={handleImageChange}
                onError={setUploadError}
                title="Drop a screenshot here"
                hint="Or choose a file from your device (max 8 MB)."
                busy={extracting}
              />
              {uploadError ? (
                <p role="alert" className="text-xs text-destructive">
                  {uploadError}
                </p>
              ) : null}

              <div className="flex flex-col gap-2">
                <p className="text-xs font-medium text-muted-foreground">No screenshot handy? Try a demonstration image</p>
                <div className="flex flex-wrap gap-2">
                  {SCREENSHOT_SAMPLES.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => void handleSample(sample)}
                      disabled={extracting}
                      className="group flex items-center gap-2.5 rounded-xl border border-border/80 bg-background/40 p-2 pr-3 text-left transition-colors hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-primary/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={sample.src}
                        alt=""
                        className="h-12 w-10 rounded-lg border border-border/60 object-cover"
                      />
                      <span className="flex flex-col">
                        <span className="text-xs font-medium text-foreground/90">{sample.label}</span>
                        <span className="text-[11px] text-muted-foreground">{sample.hint}</span>
                      </span>
                    </button>
                  ))}
                </div>
                {sampleError ? (
                  <p role="alert" className="text-xs text-destructive">
                    {sampleError}
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Extracted text</CardTitle>
              <CardDescription>OCR output from your screenshot. Edit any misread characters, then re-analyse the corrected text.</CardDescription>
            </CardHeader>
            <CardContent>
              {!image ? (
                <p className="rounded-xl border border-dashed border-border/70 px-4 py-6 text-center text-sm text-muted-foreground">
                  Upload a screenshot or choose a sample to see the extracted text here.
                </p>
              ) : extracting ? (
                <div className="flex flex-col gap-3" aria-live="polite" aria-busy="true">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-primary">
                      <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                      {ocrStatus || 'Extracting text…'}
                    </span>
                    <span className="font-mono text-muted-foreground tabular-nums">{Math.round(progress * 100)}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-300"
                      style={{ width: `${Math.max(progress * 100, 4)}%` }}
                    />
                  </div>
                  <div className="flex flex-col gap-2 pt-1">
                    <Skeleton className="h-3.5 w-full" />
                    <Skeleton className="h-3.5 w-11/12" />
                    <Skeleton className="h-3.5 w-3/4" />
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    The first extraction downloads the OCR engine files, so it can take a few seconds.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleReanalyse} className="flex flex-col gap-3" noValidate>
                  {ocrError ? (
                    <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-warning/35 bg-warning/5 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
                      <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden="true" />
                      <span>{ocrError}</span>
                    </div>
                  ) : null}
                  <label htmlFor="extracted-text" className="sr-only">
                    Extracted text
                  </label>
                  <Textarea
                    id="extracted-text"
                    value={text}
                    onChange={(event) => {
                      setText(event.target.value)
                      if (fieldError) setFieldError(null)
                    }}
                    placeholder="Extracted text will appear here…"
                    className="min-h-[150px] font-mono text-[13px]"
                    disabled={isLoading}
                    aria-invalid={fieldError ? true : undefined}
                    aria-describedby={fieldError ? 'extracted-text-error' : undefined}
                  />
                  {fieldError ? (
                    <p id="extracted-text-error" role="alert" className="text-xs text-destructive">
                      {fieldError}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="submit" size="lg" className="px-4" disabled={!canReanalyse && result !== null}>
                      {isLoading ? (
                        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Sparkles className="size-4" aria-hidden="true" />
                      )}
                      {isLoading ? 'Analysing…' : 'Re-analyse text'}
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      {edited
                        ? 'Text has changed since the last analysis.'
                        : result
                          ? 'Analysis matches the text above.'
                          : 'Edit the text if OCR misread something.'}
                    </span>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          {!image && !extracting ? (
            <EmptyState
              icon={ScanText}
              title="No screenshot analysed yet"
              description="Upload an image on the left. Once the text is extracted you can review it and the risk analysis will appear here automatically."
              className="py-14"
            />
          ) : null}
          {extracting ? <ResultSkeleton label="Extracting text, then scanning for scam indicators…" /> : null}
          {image && !extracting && status === 'error' && error ? (
            <ErrorState title="Analysis failed" message={error} onRetry={retry} />
          ) : null}
          {image && !extracting && result && status === 'success' ? (
            <AnalysisResultPanel result={result} saved={saved} onSave={save} />
          ) : null}
          {image && !extracting && !result && status !== 'error' && !isLoading && ocrError ? (
            <EmptyState
              icon={TriangleAlert}
              title="Text could not be extracted"
              description="Type or paste the message from the screenshot into the extracted-text box on the left, then run the analysis."
            />
          ) : null}
        </div>
      </div>
    </div>
  )
}
