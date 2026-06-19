export interface GalleryImage {
  id: string
  prompt: string
  resultUrl: string
  createdAt: Date
  status?: string
  aspectRatio?: 'square' | 'portrait' | 'landscape' | 'tall'
}

export type DateFilter = 'all' | 'today' | 'week' | 'month'
