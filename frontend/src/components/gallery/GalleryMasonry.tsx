import { AnimatePresence } from 'framer-motion'
import { ImageIcon, Loader2 } from 'lucide-react'
import type { GalleryImage } from '../../types/gallery'
import { GalleryCard } from './GalleryCard'

interface GalleryMasonryProps {
  images: GalleryImage[]
  onDelete: (id: string) => void
  deletingId: string | null
  sentinelRef: React.RefObject<HTMLDivElement | null>
  isLoadingMore: boolean
  hasMore: boolean
}

export function GalleryMasonry({
  images,
  onDelete,
  deletingId,
  sentinelRef,
  isLoadingMore,
  hasMore,
}: GalleryMasonryProps) {
  return (
    <>
      <div className="columns-2 gap-4 sm:columns-3 lg:columns-4 xl:columns-5">
        <AnimatePresence mode="popLayout">
          {images.map((image, i) => (
            <GalleryCard
              key={image.id}
              image={image}
              index={i}
              onDelete={onDelete}
              isDeleting={deletingId === image.id}
            />
          ))}
        </AnimatePresence>
      </div>

      <div ref={sentinelRef} className="flex justify-center py-8">
        {isLoadingMore && (
          <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-white/40">
            <Loader2 className="h-4 w-4 animate-spin text-violet-500" />
            Loading more…
          </div>
        )}
        {!hasMore && images.length > 0 && (
          <p className="text-xs text-zinc-400 dark:text-white/30">You&apos;ve reached the end</p>
        )}
      </div>
    </>
  )
}

export function GalleryEmpty({ hasFilters }: { hasFilters: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-black/10 py-20 dark:border-white/15">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10">
        <ImageIcon className="h-7 w-7 text-violet-500 dark:text-violet-400" />
      </div>
      <p className="mt-4 text-sm font-medium text-zinc-700 dark:text-white/70">
        {hasFilters ? 'No images match your filters' : 'Your gallery is empty'}
      </p>
      <p className="mt-1 text-xs text-zinc-500 dark:text-white/40">
        {hasFilters
          ? 'Try adjusting your search or date filter'
          : 'Generate photos in Studio to see them here'}
      </p>
    </div>
  )
}
