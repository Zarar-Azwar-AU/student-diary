const MAX_ORIGINAL = 1024 * 1024
const MAX_STORED = 600_000

export async function compressDiaryImage(file: File): Promise<string> {
  if (file.size >= MAX_ORIGINAL) throw new Error('Images must be under 1 MB.')
  if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
    throw new Error('Attach a JPG, PNG, GIF, or WEBP image.')
  }
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('That file isn’t a JPG, PNG, GIF, or WEBP image we can show.')
  }
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, 1))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser could not prepare the image.')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  let quality = 0.72
  let data = canvas.toDataURL('image/jpeg', quality)
  while (data.length > MAX_STORED && quality > 0.45) {
    quality -= 0.08
    data = canvas.toDataURL('image/jpeg', quality)
  }
  if (data.length > MAX_STORED) throw new Error('That photo is still too large after compression. Try a smaller one.')
  return data
}
