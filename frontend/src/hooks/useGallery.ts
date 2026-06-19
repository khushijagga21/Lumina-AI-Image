import { useCallback, useEffect, useMemo, useState } from 'react'
import { galleryApi, type GalleryItem } from '../lib/api'
import type { DateFilter } from '../types/gallery'

const PAGE_SIZE = 24

function dateFilterToRange(filter: DateFilter): { date_from?: string; date_to?: string } {
  if (filter === 'all') return {}
  const now = new Date()
  if (filter === 'today') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    return { date_from: start.toISOString() }
  }
  if (filter === 'week') {
    const start = new Date(now)
    start.setDate(start.getDate() - 7)
    return { date_from: start.toISOString() }
  }
  if (filter === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1)
    return { date_from: start.toISOString() }
  }
  return {}
}

export function useGallery() {
  const [images, setImages] = useState<GalleryItem[]>([])
  const [query, setQuery] = useState('')
  const [dateFilter, setDateFilter] = useState<DateFilter>('all')
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchPage = useCallback(
    async (pageNum: number, append: boolean) => {
      const range = dateFilterToRange(dateFilter)
      const data = await galleryApi.list({
        page: pageNum,
        page_size: PAGE_SIZE,
        search: query.trim() || undefined,
        ...range,
      })
      setImages((prev) => (append ? [...prev, ...data.items] : data.items))
      setHasMore(data.has_more)
      setPage(pageNum)
    },
    [query, dateFilter],
  )

  useEffect(() => {
    setIsLoading(true)
    fetchPage(1, false).finally(() => setIsLoading(false))
  }, [fetchPage])

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoadingMore) return
    setIsLoadingMore(true)
    try {
      await fetchPage(page + 1, true)
    } finally {
      setIsLoadingMore(false)
    }
  }, [hasMore, isLoadingMore, page, fetchPage])

  const setQueryAndReset = useCallback((value: string) => {
    setQuery(value)
    setPage(1)
  }, [])

  const setDateFilterAndReset = useCallback((value: DateFilter) => {
    setDateFilter(value)
    setPage(1)
  }, [])

  const deleteImage = useCallback(async (id: string) => {
    setDeletingId(id)
    try {
      await galleryApi.delete(id)
      setImages((prev) => prev.filter((img) => img.id !== id))
    } finally {
      setDeletingId(null)
    }
  }, [])

  const visibleImages = useMemo(
    () =>
      images.map((img) => ({
        id: img.id,
        prompt: img.prompt,
        resultUrl: img.result_url || '',
        createdAt: new Date(img.created_at),
        status: img.status,
      })),
    [images],
  )

  return {
    query,
    setQuery: setQueryAndReset,
    dateFilter,
    setDateFilter: setDateFilterAndReset,
    visibleImages,
    totalCount: images.length,
    hasMore,
    isLoadingMore,
    isLoading,
    loadMore,
    deleteImage,
    deletingId,
  }
}
