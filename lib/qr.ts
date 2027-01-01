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


/** Loads a bundled sample image into an object-URL backed File for the dropzone. */
export async function loadSampleImage(src: string, fileName: string): Promise<{ file: File; url: string }> {
  const response = await fetch(src)
  if (!response.ok) throw new Error('SAMPLE_UNAVAILABLE')
  const blob = await response.blob()
  const type = blob.type || (src.endsWith('.png') ? 'image/png' : 'image/jpeg')
  const file = new File([blob], fileName, { type })
  return { file, url: URL.createObjectURL(file) }
}
