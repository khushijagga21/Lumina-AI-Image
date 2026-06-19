export type ImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp'

export type UploadStatus = 'validating' | 'uploading' | 'complete' | 'error'

export interface UploadFileItem {
  id: string
  file: File
  preview: string
  progress: number
  status: UploadStatus
  error?: string
  serverId?: string
}

export interface ImageUploadConfig {
  maxFiles?: number
  maxSizeBytes?: number
  acceptedTypes?: ImageMimeType[]
}

export interface ValidationResult {
  valid: boolean
  error?: string
}
