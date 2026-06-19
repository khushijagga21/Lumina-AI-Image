import type { ImageMimeType, ValidationResult } from '../types/upload'

export const ACCEPTED_MIME_TYPES: ImageMimeType[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
]

export const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const

export const DEFAULT_MAX_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB
export const DEFAULT_MAX_FILES = 10

export const ACCEPT_ATTRIBUTE = ACCEPTED_MIME_TYPES.join(',')

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getExtension(name: string): string {
  const idx = name.lastIndexOf('.')
  return idx >= 0 ? name.slice(idx).toLowerCase() : ''
}

export function isAcceptedImageType(file: File): boolean {
  if (ACCEPTED_MIME_TYPES.includes(file.type as ImageMimeType)) return true
  const ext = getExtension(file.name)
  return ACCEPTED_EXTENSIONS.includes(ext as (typeof ACCEPTED_EXTENSIONS)[number])
}

export function validateImageFile(
  file: File,
  maxSizeBytes = DEFAULT_MAX_SIZE_BYTES,
): ValidationResult {
  if (!isAcceptedImageType(file)) {
    return {
      valid: false,
      error: `"${file.name}" is not supported. Use JPG, PNG, or WEBP.`,
    }
  }

  if (file.size === 0) {
    return { valid: false, error: `"${file.name}" is empty.` }
  }

  if (file.size > maxSizeBytes) {
    return {
      valid: false,
      error: `"${file.name}" exceeds ${formatFileSize(maxSizeBytes)} limit.`,
    }
  }

  return { valid: true }
}

export async function validateImageDimensions(
  file: File,
  minWidth = 200,
  minHeight = 200,
): Promise<ValidationResult> {
  const url = URL.createObjectURL(file)

  try {
    const dimensions = await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
      img.onerror = () => reject(new Error('Could not read image'))
      img.src = url
    })

    if (dimensions.width < minWidth || dimensions.height < minHeight) {
      return {
        valid: false,
        error: `"${file.name}" must be at least ${minWidth}×${minHeight}px.`,
      }
    }

    return { valid: true }
  } catch {
    return { valid: false, error: `"${file.name}" could not be loaded as an image.` }
  } finally {
    URL.revokeObjectURL(url)
  }
}
