import { motion } from 'framer-motion'
import { Download, Loader2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { GalleryImage } from '../../types/gallery'
import { downloadGalleryImage } from '../../lib/downloadImage'
import { cn } from '../../lib/utils'

const ASPECT_CLASSES: Record<string, string> = {
  square: 'aspect-square',
  portrait: 'aspect-[3/4]',
  landscape: 'aspect-[4/3]',
  tall: 'aspect-[2/3]',
}

function formatDate(date: Date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

interface GalleryCardProps {
  image: GalleryImage
  index: number
  onDelete: (id: string) => void
  isDeleting: boolean
}

export function GalleryCard({ image, index, onDelete, isDeleting }: GalleryCardProps) {
  const [isDownloading, setIsDownloading] = useState(false)

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsDownloading(true)
    try {
      await downloadGalleryImage(image)
    } finally {
      setIsDownloading(false)
    }
  }

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (window.confirm('Delete this image? This cannot be undone.')) {
      onDelete(image.id)
    }
  }

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: isDeleting ? 0.4 : 1, y: 0, scale: isDeleting ? 0.95 : 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.03, 0.3) }}
      className="group relative mb-4 break-inside-avoid overflow-hidden rounded-xl border border-black/8 transition hover:border-violet-500/30 dark:border-white/10"
    >
      <div className={cn('relative w-full', ASPECT_CLASSES[image.aspectRatio || 'landscape'])}>
        {image.resultUrl ? (
          <img src={image.resultUrl} alt={image.prompt} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-violet-900 to-purple-950" />
        )}
      </div>

      <div className="absolute inset-0 bg-black/0 transition duration-300 group-hover:bg-black/35" />

      <div className="absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-black/85 via-black/50 to-transparent p-3 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
        <p className="line-clamp-2 text-xs leading-relaxed text-white/90">{image.prompt}</p>
        <p className="mt-1 text-[10px] text-white/50">{formatDate(image.createdAt)}</p>
      </div>

      <div className="absolute right-2 top-2 flex gap-1.5 opacity-0 transition duration-200 group-hover:opacity-100">
        <button
          type="button"
          onClick={handleDownload}
          disabled={isDownloading || isDeleting}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/75 disabled:opacity-50"
          aria-label="Download image"
        >
          {isDownloading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={isDeleting}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/55 text-white backdrop-blur-sm transition hover:bg-red-600/90 disabled:opacity-50"
          aria-label="Delete image"
        >
          {isDeleting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </motion.article>
  )
}
