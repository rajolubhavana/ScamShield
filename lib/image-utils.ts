/** Loads a bundled sample image into an object-URL backed File for the dropzone. */
export async function loadSampleImage(
  src: string,
  fileName: string
): Promise<{ file: File; url: string }> {
  const response = await fetch(src)

  if (!response.ok) throw new Error('SAMPLE_UNAVAILABLE')

  const blob = await response.blob()
  const type =
    blob.type || (src.endsWith('.png') ? 'image/png' : 'image/jpeg')

  const file = new File([blob], fileName, { type })

  return { file, url: URL.createObjectURL(file) }
}