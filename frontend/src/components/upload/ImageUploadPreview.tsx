import { motion, AnimatePresence } from 'framer-motion'
import { AlertCircle, ImagePlus, X } from 'lucide-react'
import type { UploadFileItem } from '../../types/upload'
import { formatFileSize } from '../../lib/imageValidation'
import { UploadProgressBar } from './UploadProgressBar'
import { cn } from '../../lib/utils'

interface ImageUploadPreviewProps {
  files: UploadFileItem[]
  maxFiles: number
  canAddMore: boolean
  onRemove: (id: string) => void
  onAddMore: (files: FileList) => void
}

export function ImageUploadPreview({
  files,
  maxFiles,
  canAddMore,
  onRemove,
  onAddMore,
}: ImageUploadPreviewProps) {
  if (files.length === 0) return null

  const validCount = files.filter((f) => f.status !== 'error').length

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        className="space-y-3"
      >
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-white/40">
          <span>{validCount} of {maxFiles} images</span>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
          {files.map((item) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={cn(
                'group relative aspect-square overflow-hidden rounded-xl border',
                item.status === 'error'
                  ? 'border-red-500/40'
                  : 'border-black/10 dark:border-white/10',
              )}
            >
              {item.status !== 'error' ? (
                <img
                  src={item.preview}
                  alt={item.file.name}
                  className={cn(
                    'h-full w-full object-cover transition',
                    item.status === 'uploading' || item.status === 'validating'
                      ? 'opacity-70'
                      : 'opacity-100',
                  )}
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center bg-red-500/10 p-2 text-center">
                  <AlertCircle className="h-5 w-5 text-red-500" />
                  <p className="mt-1 line-clamp-3 text-[9px] text-red-600 dark:text-red-400">
                    {item.error}
                  </p>
                </div>
              )}

              <UploadProgressBar progress={item.progress} status={item.status} />

              <button
                type="button"
                onClick={() => onRemove(item.id)}
                className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white opacity-0 transition hover:bg-black/80 group-hover:opacity-100"
                aria-label={`Remove ${item.file.name}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>

              {item.status === 'complete' && (
                <div className="absolute bottom-1 left-1 rounded bg-black/55 px-1.5 py-0.5 text-[9px] text-white/80 opacity-0 transition group-hover:opacity-100">
                  {formatFileSize(item.file.size)}
                </div>
              )}
            </motion.div>
          ))}

          {canAddMore && (
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-black/15 bg-black/[0.02] transition hover:border-violet-500/30 hover:bg-violet-500/5 dark:border-white/15 dark:bg-white/[0.02] dark:hover:border-violet-500/40">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                multiple
                className="hidden"
                onChange={(e) => e.target.files && onAddMore(e.target.files)}
              />
              <ImagePlus className="h-5 w-5 text-zinc-400 dark:text-white/30" />
              <span className="mt-1 text-[10px] text-zinc-400 dark:text-white/35">Add</span>
            </label>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
