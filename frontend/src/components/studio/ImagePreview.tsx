import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, Download, Expand, ImageIcon, RefreshCw } from 'lucide-react'
import type { Generation } from '../../types/studio'
import type { GenerationStage } from '../../types/generation'
import { GenerationWorkflowPanel } from './GenerationWorkflowPanel'
import { cn } from '../../lib/utils'

const ASPECT_MAP = {
  '1:1': 'aspect-square',
  '4:3': 'aspect-[4/3]',
  '16:9': 'aspect-video',
  '9:16': 'aspect-[9/16]',
} as const

interface ImagePreviewProps {
  generation: Generation | null
  isGenerating: boolean
  currentStage: GenerationStage | null
  stageProgress: number
  overallProgress: number
  aspectRatio: keyof typeof ASPECT_MAP
}

const MOCK_GRADIENTS: Record<string, string> = {
  'mock-1': 'linear-gradient(135deg, #1e1b4b 0%, #4c1d95 50%, #0f172a 100%)',
  'mock-2': 'linear-gradient(135deg, #0c4a6e 0%, #1e3a5f 50%, #0f172a 100%)',
  'mock-3': 'linear-gradient(135deg, #14532d 0%, #1e3a2f 50%, #0f172a 100%)',
}

export function ImagePreview({
  generation,
  isGenerating,
  currentStage,
  stageProgress,
  overallProgress,
  aspectRatio,
}: ImagePreviewProps) {
  const isMock = generation?.id.startsWith('mock-')
  const hasImage =
    generation?.status === 'completed' &&
    (generation.imageUrl || isMock)
  const showCompleteBadge = currentStage === 'complete' && hasImage

  return (
    <div className="flex h-full min-h-[320px] flex-col">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Preview</h2>
        {hasImage && !isGenerating && generation?.imageUrl && !isMock && (
          <div className="flex gap-1">
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-black/5 hover:text-zinc-900 dark:text-white/50 dark:hover:bg-white/10 dark:hover:text-white"
              aria-label="Regenerate"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-black/5 hover:text-zinc-900 dark:text-white/50 dark:hover:bg-white/10 dark:hover:text-white"
              aria-label="Expand"
            >
              <Expand className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-black/5 hover:text-zinc-900 dark:text-white/50 dark:hover:bg-white/10 dark:hover:text-white"
              aria-label="Download"
            >
              <Download className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-2xl border border-black/8 bg-black/[0.02] dark:border-white/10 dark:bg-surface-900/60">
        <AnimatePresence mode="wait">
          {isGenerating && currentStage ? (
            <motion.div
              key="workflow"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="w-full max-w-md px-4 py-6"
            >
              <GenerationWorkflowPanel
                currentStage={currentStage}
                stageProgress={stageProgress}
                overallProgress={overallProgress}
              />
            </motion.div>
          ) : hasImage ? (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className={cn('relative w-full max-w-2xl', ASPECT_MAP[aspectRatio])}
            >
              {showCompleteBadge && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="absolute -top-10 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Generation complete
                </motion.div>
              )}
              {generation.imageUrl && !isMock ? (
                <img
                  src={generation.imageUrl}
                  alt="Generated result"
                  className="absolute inset-0 h-full w-full rounded-xl object-cover"
                />
              ) : (
                <div
                  className="absolute inset-0 rounded-xl"
                  style={{
                    background: isMock
                      ? MOCK_GRADIENTS[generation.id] ?? generation.imageUrl
                      : generation.imageUrl,
                  }}
                />
              )}
              <div className="absolute inset-0 rounded-xl bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.08),transparent_50%)]" />
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
                <p className="line-clamp-2 text-xs text-white/70">{generation.prompt}</p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center px-6 text-center"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-black/15 bg-black/[0.02] dark:border-white/15 dark:bg-white/[0.02]">
                <ImageIcon className="h-7 w-7 text-zinc-300 dark:text-white/20" />
              </div>
              <p className="mt-4 text-sm font-medium text-zinc-500 dark:text-white/50">No image yet</p>
              <p className="mt-1 max-w-xs text-xs text-zinc-400 dark:text-white/30">
                Upload reference photos, write a prompt, and hit Generate to see your result here
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
