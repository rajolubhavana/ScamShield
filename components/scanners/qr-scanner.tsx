'use client'

import { useRef, useState } from 'react'
import { Check, Copy, QrCode } from 'lucide-react'
import { useAnalysis } from '@/hooks/use-analysis'
import { QR_SAMPLES, type ImageSample } from '@/lib/demo-data'
import { decodeQrFromImageUrl, loadSampleImage } from '@/lib/qr'
import { AnalysisResultPanel } from '@/components/shared/analysis-result-panel'
import { DemoNotice } from '@/components/shared/demo-notice'
import { ImageDropzone, type UploadedImage } from '@/components/shared/image-dropzone'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState, ErrorState, ResultSkeleton } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

export function QrScanner() {
  const [image, setImage] = useState<UploadedImage | null>(null)
  const [decoded, setDecoded] = useState<string | null>(null)
  const [decoding, setDecoding] = useState(false)
  const [decodeError, setDecodeError] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [sampleError, setSampleError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const decodeRequestRef = useRef(0)
  const imageRef = useRef<UploadedImage | null>(null)
  const { result, status, error, saved, isLoading, run, retry, save, reset } = useAnalysis()

  const decode = async (next: UploadedImage) => {
    const requestId = ++decodeRequestRef.current
    setDecoding(true)
    setDecodeError(null)
    setDecoded(null)
    try {
      const content = await decodeQrFromImageUrl(next.url)
      if (requestId !== decodeRequestRef.current) return
      setDecoded(content)
      void run({ kind: 'qr', text: content, preview: content })
    } catch {
      if (requestId !== decodeRequestRef.current) return
      setDecodeError('No QR code could be read from that image. Try a sharper, closer photo with the whole code visible and good contrast.')
    } finally {
      if (requestId === decodeRequestRef.current) setDecoding(false)
    }
  }

  const handleImageChange = (next: UploadedImage | null) => {
    if (imageRef.current && imageRef.current.url !== next?.url) URL.revokeObjectURL(imageRef.current.url)
    imageRef.current = next
    setImage(next)
    setUploadError(null)
    setSampleError(null)
    setCopied(false)
    decodeRequestRef.current += 1
    setDecoding(false)
    setDecodeError(null)
    setDecoded(null)
    reset()
    if (next) void decode(next)
  }

  const handleSample = async (sample: ImageSample) => {
    setSampleError(null)
    try {
      const uploaded = await loadSampleImage(sample.src, `${sample.id}.png`)
      handleImageChange(uploaded)
    } catch {
      setSampleError('The demonstration QR image could not be loaded. Please try uploading an image instead.')
    }
  }

  const handleRetryDecode = () => {
    if (imageRef.current) void decode(imageRef.current)
  }

  const handleCopy = async () => {
    if (!decoded) return
    try {
      await navigator.clipboard.writeText(decoded)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const busy = decoding || isLoading

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <PageHeader
        eyebrow="Scan"
        title="QR Scanner"
        description="Upload a QR code image to decode it on this device and check where it leads. Links are run through the URL rules; plain text is checked for scam wording."
      />
      <DemoNotice />

      <div className="grid items-start gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader>
            <CardTitle>QR image</CardTitle>
            <CardDescription>PNG, JPG, WebP or GIF up to 8 MB. Decoding uses jsQR in your browser — the image is never uploaded.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <ImageDropzone
              value={image}
              onChange={handleImageChange}
              onError={setUploadError}
              title="Drop a QR code image here"
              hint="Or choose a file from your device (max 8 MB)."
              busy={busy}
            />
            {uploadError ? (
              <p role="alert" className="text-xs text-destructive">
                {uploadError}
              </p>
            ) : null}

            <div className="flex flex-col gap-2">
              <p className="text-xs font-medium text-muted-foreground">No QR code handy? Try a demonstration image</p>
              <div className="flex flex-wrap gap-2">
                {QR_SAMPLES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => void handleSample(sample)}
                    disabled={busy}
                    className="group flex items-center gap-2.5 rounded-xl border border-border/80 bg-background/40 p-2 pr-3 text-left transition-colors hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-primary/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sample.src}
                      alt=""
                      className="size-10 rounded-lg border border-border/60 bg-white object-contain"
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

            {decoded ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-mono text-[10px] tracking-[0.2em] text-muted-foreground uppercase">Decoded content</p>
                  <Button type="button" variant="outline" size="xs" onClick={() => void handleCopy()}>
                    {copied ? <Check className="size-3" aria-hidden="true" /> : <Copy className="size-3" aria-hidden="true" />}
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                </div>
                <p
                  aria-live="polite"
                  className="max-h-32 overflow-y-auto rounded-xl border border-border/60 bg-background/50 px-3.5 py-3 font-mono text-xs leading-relaxed break-all text-foreground/90"
                >
                  {decoded}
                </p>
              </div>
            ) : null}
          </CardContent>
          <CardFooter>
            <p className="text-xs leading-relaxed text-muted-foreground">
              QR codes can hide links in plain sight. Always preview the destination before opening it — or check it here
              first.
            </p>
          </CardFooter>
        </Card>

        <div className="flex flex-col gap-4">
          {!image && !decoding && !decodeError ? (
            <EmptyState
              icon={QrCode}
              title="Nothing decoded yet"
              description="Add a QR code image on the left. Once it is decoded, the content preview appears there and the risk analysis appears here."
              className="py-14"
            />
          ) : null}
          {decoding || (status === 'idle' && image && !decodeError && !decoded) ? (
            <ResultSkeleton label="Decoding QR code…" />
          ) : null}
          {decodeError && !decoding ? (
            <ErrorState title="QR code not recognised" message={decodeError} onRetry={handleRetryDecode} retryLabel="Try decoding again" />
          ) : null}
          {image && !decoding && status === 'error' && error ? (
            <ErrorState title="Analysis failed" message={error} onRetry={retry} />
          ) : null}
          {result && status === 'success' ? <AnalysisResultPanel result={result} saved={saved} onSave={save} /> : null}
        </div>
      </div>
    </div>
  )
}
