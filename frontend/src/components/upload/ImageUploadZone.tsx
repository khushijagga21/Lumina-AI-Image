import { motion } from 'framer-motion'
import { AlertCircle, Upload } from 'lucide-react'
import { ACCEPT_ATTRIBUTE, formatFileSize, DEFAULT_MAX_SIZE_BYTES } from '../../lib/imageValidation'
import { cn } from '../../lib/utils'

interface ImageUploadZoneProps {
  isDragging: boolean
  disabled: boolean
  onDragOver: (e: React.DragEvent) => void
  onDragLeave: (e: React.DragEvent) => void
  onDrop: (e: React.DragEvent) => void
  onFileSelect: (files: FileList) => void
}

export function ImageUploadZone({
  isDragging,
  disabled,
  onDragOver,
  onDragLeave,
  onDrop,
  onFileSelect,
}: ImageUploadZoneProps) {
  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        'relative flex min-h-[150px] flex-col items-center justify-center rounded-xl border-2 border-dashed transition-all duration-200',
        disabled && 'pointer-events-none opacity-50',
        isDragging
          ? 'border-violet-500/60 bg-violet-500/10 scale-[1.01]'
          : 'border-black/15 bg-black/[0.02] hover:border-violet-500/30 hover:bg-violet-500/[0.03] dark:border-white/15 dark:bg-white/[0.02] dark:hover:border-violet-500/40',
      )}
    >
      <input
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        multiple
        disabled={disabled}
        className="absolute inset-0 cursor-pointer opacity-0"
        onChange={(e) => {
          if (e.target.files?.length) onFileSelect(e.target.files)
          e.target.value = ''
        }}
      />

      <motion.div
        animate={isDragging ? { scale: 1.05, y: -2 } : { scale: 1, y: 0 }}
        className="pointer-events-none flex flex-col items-center px-4 py-6 text-center"
      >
        <div
          className={cn(
            'flex h-11 w-11 items-center justify-center rounded-xl transition-colors',
            isDragging ? 'bg-violet-500/25' : 'bg-violet-500/15',
          )}
        >
          <Upload className="h-5 w-5 text-violet-600 dark:text-violet-400" />
        </div>
        <p className="mt-3 text-sm font-medium text-zinc-800 dark:text-white/80">
          {isDragging ? 'Drop to upload' : 'Drag & drop images here'}
        </p>
        <p className="mt-1 text-xs text-zinc-500 dark:text-white/40">
          or click to browse
        </p>
        <p className="mt-2 text-[11px] text-zinc-400 dark:text-white/30">
          JPG · PNG · WEBP · max {formatFileSize(DEFAULT_MAX_SIZE_BYTES)} each
        </p>
      </motion.div>
    </div>
  )
}

interface UploadErrorListProps {
  errors: string[]
  onDismiss: () => void
}

export function UploadErrorList({ errors, onDismiss }: UploadErrorListProps) {
  if (errors.length === 0) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2.5"
    >
      <div className="flex items-start gap-2">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
        <div className="min-w-0 flex-1">
          <ul className="space-y-1">
            {errors.map((err) => (
              <li key={err} className="text-xs text-red-700 dark:text-red-300">
                {err}
              </li>
            ))}
          </ul>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 text-xs text-red-600 hover:text-red-500 dark:text-red-400"
        >
          Dismiss
        </button>
      </div>
    </motion.div>
  )
}
