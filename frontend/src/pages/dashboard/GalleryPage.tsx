import { FadeIn } from '../../components/ui/FadeIn'
import { GalleryToolbar } from '../../components/gallery/GalleryToolbar'
import { GalleryMasonry, GalleryEmpty } from '../../components/gallery/GalleryMasonry'
import { useGallery } from '../../hooks/useGallery'
import { useInfiniteScroll } from '../../hooks/useInfiniteScroll'

export function GalleryPage() {
  const gallery = useGallery()

  const sentinelRef = useInfiniteScroll({
    onLoadMore: gallery.loadMore,
    hasMore: gallery.hasMore,
    isLoading: gallery.isLoadingMore,
  })

  const hasFilters = gallery.query.trim().length > 0 || gallery.dateFilter !== 'all'

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <FadeIn>
        <GalleryToolbar
          query={gallery.query}
          onQueryChange={gallery.setQuery}
          dateFilter={gallery.dateFilter}
          onDateFilterChange={gallery.setDateFilter}
          totalCount={gallery.totalCount}
        />
      </FadeIn>

      <div className="mt-6">
        {gallery.visibleImages.length === 0 ? (
          <GalleryEmpty hasFilters={hasFilters} />
        ) : (
          <GalleryMasonry
            images={gallery.visibleImages}
            onDelete={gallery.deleteImage}
            deletingId={gallery.deletingId}
            sentinelRef={sentinelRef}
            isLoadingMore={gallery.isLoadingMore}
            hasMore={gallery.hasMore}
          />
        )}
      </div>
    </div>
  )
}
