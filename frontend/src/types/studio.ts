export interface UploadedImage {
  id: string
  file: File
  preview: string
}

export interface Generation {
  id: string
  prompt: string
  imageUrl: string
  createdAt: Date
  status: 'completed' | 'generating' | 'failed'
}

export interface StudioSettings {
  identityStrength: number
  style: 'dslr' | 'portrait' | 'cinematic'
  aspectRatio: '1:1' | '4:3' | '16:9' | '9:16'
}
