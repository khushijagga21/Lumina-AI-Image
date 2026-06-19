import { galleryApi } from './api'
import type { GalleryImage } from '../types/gallery'

export async function downloadGalleryImage(image: GalleryImage): Promise<void> {
  let url = image.resultUrl
  if (!url) {
    const data = await galleryApi.download(image.id)
    url = data.download_url
  }

  const res = await fetch(url)
  const blob = await res.blob()
  const objectUrl = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = objectUrl
  a.download = `lumina-${image.id}.png`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(objectUrl)
}
