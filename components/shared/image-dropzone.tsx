'use client'

import { useEffect, useRef, useState } from 'react'
import { ImageUp, RefreshCw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface UploadedImage {
  file: File
  url: string
}

interface ImageDropzoneProps {
  value: UploadedImage | null
  onChange: (next: UploadedImage | null) => void
  onError?: (message: string) => void
  title: string
  hint: string
  busy?: boolean
  disabled?: boolean
  className?: string
}

const MAX_BYTES = 8 * 1024 * 1024

export function ImageDropzone({ value, onChange, onError, title, hint, busy, disabled, className }: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const latestUrl = useRef<string | null>(null)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    latestUrl.current = value?.url ?? null
  }, [value])

  useEffect(
    () => () => {
      if (latestUrl.current) URL.revokeObjectURL(latestUrl.current)
    },
    [],
  )

  const acceptFiles = (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      onError?.('That file is not an image. Upload a PNG, JPG, WebP or GIF file.')
      return
    }
    if (file.size > MAX_BYTES) {
      onError?.('That image is larger than 8 MB. Crop or compress it and try again.')
      return
    }
    if (latestUrl.current) URL.revokeObjectURL(latestUrl.current)
    onChange({ file, url: URL.createObjectURL(file) })
  }

  const blocked = disabled || busy

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault()
        if (!blocked) setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        if (!blocked) acceptFiles(event.dataTransfer.files)
      }}
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed px-4 py-6 text-center transition-colors',
        dragging ? 'border-primary/70 bg-primary/5' : 'border-border/80 bg-background/30',
        className,
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="sr-only"
        aria-label={`${title} — choose an image file`}
        onChange={(event) => {
          acceptFiles(event.target.files)
          event.target.value = ''
        }}
      />

      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={value.url}
          alt={`Preview of ${value.file.name}`}
          className="max-h-56 w-auto max-w-full rounded-xl border border-border/60 bg-white/5 object-contain"
        />
      ) : (
        <div className="flex size-12 items-center justify-center rounded-2xl border border-border/70 bg-card text-primary">
          <ImageUp className="size-5" aria-hidden="true" />
        </div>
      )}

      <div className="flex flex-col gap-1">
        <p className="max-w-full truncate text-sm font-medium">{value ? value.file.name : title}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {value ? 'Drop another image or choose a replacement.' : hint}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={blocked} onClick={() => inputRef.current?.click()}>
          {value ? <RefreshCw className="size-3.5" aria-hidden="true" /> : <ImageUp className="size-3.5" aria-hidden="true" />}
          {value ? 'Replace image' : 'Choose image'}
        </Button>
        {value && !busy ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={blocked}
            onClick={() => {
              onChange(null)
              setDragging(false)
            }}
          >
            <X className="size-3.5" aria-hidden="true" />
            Remove
          </Button>
        ) : null}
      </div>
    </div>
  )
}
