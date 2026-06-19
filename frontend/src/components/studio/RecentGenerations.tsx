import { motion } from 'framer-motion'
import { Clock, ImageIcon } from 'lucide-react'
import type { Generation } from '../../types/studio'
import { cn } from '../../lib/utils'

const MOCK_GRADIENTS: Record<string, string> = {
  'mock-1': 'linear-gradient(135deg, #1e1b4b, #4c1d95)',
  'mock-2': 'linear-gradient(135deg, #0c4a6e, #1e3a5f)',
  'mock-3': 'linear-gradient(135deg, #14532d, #1e3a2f)',
}

function timeAgo(date: Date) {
  const diff = Date.now() - date.getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

interface RecentGenerationsProps {
  generations: Generation[]
  activeId?: string
  onSelect: (gen: Generation) => void
}

export function RecentGenerations({ generations, activeId, onSelect }: RecentGenerationsProps) {
  if (generations.length === 0) return null

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white">Recent</h2>
        <span className="text-[11px] text-white/35">{generations.length} generations</span>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {generations.map((gen, i) => {
          const isActive = gen.id === activeId
          const bg = gen.id.startsWith('mock-')
            ? MOCK_GRADIENTS[gen.id]
            : gen.imageUrl || 'linear-gradient(135deg, #252533, #12121a)'

          return (
            <motion.button
              key={gen.id}
              type="button"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04 }}
              onClick={() => onSelect(gen)}
              className={cn(
                'group relative shrink-0 overflow-hidden rounded-xl border transition-all duration-200',
                'h-24 w-24 sm:h-28 sm:w-28',
                isActive
                  ? 'border-violet-500/50 ring-2 ring-violet-500/25'
                  : 'border-white/10 hover:border-white/25',
              )}
            >
              {gen.status === 'generating' ? (
                <div className="flex h-full items-center justify-center bg-white/[0.03]">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-violet-500/30 border-t-violet-400" />
                </div>
              ) : (
                <div className="h-full w-full" style={{ background: bg }} />
              )}
              <div className="absolute inset-0 bg-black/0 transition group-hover:bg-black/20" />
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-1.5 opacity-0 transition group-hover:opacity-100">
                <p className="line-clamp-2 text-left text-[9px] leading-tight text-white/80">
                  {gen.prompt}
                </p>
              </div>
              {!gen.id.startsWith('mock-') && gen.imageUrl && (
                <span className="absolute right-1 top-1 rounded bg-violet-500/80 px-1 py-0.5 text-[8px] font-medium text-white">
                  NEW
                </span>
              )}
            </motion.button>
          )
        })}
      </div>

      <div className="hidden items-center gap-1.5 text-[11px] text-white/30 sm:flex">
        <Clock className="h-3 w-3" />
        <span>Last: {timeAgo(generations[0].createdAt)}</span>
        <span className="text-white/15">·</span>
        <ImageIcon className="h-3 w-3" />
        <span>Click to preview</span>
      </div>
    </div>
  )
}
