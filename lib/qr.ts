import jsQR from 'jsqr'

const MAX_EDGE = 1200

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('IMAGE_LOAD_FAILED'))
    image.src = url
  })
}

/**
 * Decodes the first QR code found in an image entirely in the browser.
 * Throws Error('QR_NOT_FOUND') when no code could be read.
 */
export async function decodeQrFromImageUrl(url: string): Promise<string> {
  const image = await loadImage(url)
  const width = image.naturalWidth || image.width
  const height = image.naturalHeight || image.height
  if (!width || !height) throw new Error('QR_NOT_FOUND')

  const scale = Math.min(1, MAX_EDGE / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('CANVAS_UNAVAILABLE')
  context.drawImage(image, 0, 0, canvas.width, canvas.height)

  const imageData = context.getImageData(0, 0, canvas.width, canvas.height)
  const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' })
  if (!code || !code.data) throw new Error('QR_NOT_FOUND')
  return code.data
}

/** Loads a bundled sample image into an object-URL backed File for the dropzone. */
export async function loadSampleImage(src: string, fileName: string): Promise<{ file: File; url: string }> {
  const response = await fetch(src)
  if (!response.ok) throw new Error('SAMPLE_UNAVAILABLE')
  const blob = await response.blob()
  const type = blob.type || (src.endsWith('.png') ? 'image/png' : 'image/jpeg')
  const file = new File([blob], fileName, { type })
  return { file, url: URL.createObjectURL(file) }
}
