export interface OcrProgress {
  status: string
  progress: number
}

/**
 * Extracts text from an image in the browser with Tesseract.js.
 * The worker script is self-hosted; language data and the OCR core load from
 * public CDNs on first use, so extraction needs network access.
 */
export async function extractTextFromImageUrl(url: string, onProgress?: (progress: OcrProgress) => void): Promise<string> {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('eng', 1, {
    workerPath: '/tesseract/worker.min.js',
    logger: (message: { status: string; progress: number }) => {
      onProgress?.({ status: message.status, progress: Math.max(0, Math.min(1, message.progress || 0)) })
    },
  })
  try {
    const { data } = await worker.recognize(url)
    return (data.text ?? '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  } finally {
    await worker.terminate()
  }
}
