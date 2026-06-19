import { Calendar, Search } from 'lucide-react'
import type { DateFilter } from '../../types/gallery'
import { cn } from '../../lib/utils'

const DATE_OPTIONS: { value: DateFilter; label: string }[] = [
  { value: 'all', label: 'All time' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Last 7 days' },
  { value: 'month', label: 'This month' },
]

interface GalleryToolbarProps {
  query: string
  onQueryChange: (value: string) => void
  dateFilter: DateFilter
  onDateFilterChange: (value: DateFilter) => void
  totalCount: number
}

export function GalleryToolbar({
  query,
  onQueryChange,
  dateFilter,
  onDateFilterChange,
  totalCount,
}: GalleryToolbarProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Your Gallery</h2>
        <p className="text-sm text-zinc-500 dark:text-white/40">
          {totalCount} {totalCount === 1 ? 'image' : 'images'}
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 rounded-xl border border-black/8 bg-black/[0.02] px-3 py-2 dark:border-white/10 dark:bg-white/[0.03] sm:w-64">
          <Search className="h-4 w-4 shrink-0 text-zinc-400 dark:text-white/40" />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search by prompt…"
            className="w-full bg-transparent text-sm text-zinc-700 placeholder:text-zinc-400 focus:outline-none dark:text-white dark:placeholder:text-white/30"
          />
        </div>

        <div className="relative">
          <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400 dark:text-white/40" />
          <select
            value={dateFilter}
            onChange={(e) => onDateFilterChange(e.target.value as DateFilter)}
            className={cn(
              'w-full appearance-none rounded-xl border border-black/8 bg-black/[0.02] py-2 pr-8 pl-9 text-sm',
              'text-zinc-700 focus:border-violet-500/40 focus:outline-none',
              'dark:border-white/10 dark:bg-white/[0.03] dark:text-white',
              'sm:w-44',
            )}
          >
            {DATE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400">▾</span>
        </div>
      </div>
    </div>
  )
}
