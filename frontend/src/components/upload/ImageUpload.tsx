import type { UseImageUploadOptions } from '../../hooks/useImageUpload'
import { useImageUpload } from '../../hooks/useImageUpload'
import { ImageUploadZone, UploadErrorList } from './ImageUploadZone'
import { ImageUploadPreview } from './ImageUploadPreview'
import { cn } from '../../lib/utils'

export interface ImageUploadProps extends UseImageUploadOptions {
  title?: string
  description?: string
  className?: string
  /** Controlled mode: pass external hook return values */
  upload?: ReturnType<typeof useImageUpload>
}

export function ImageUpload({
  title = 'Reference Photos',
  description = 'Upload 1–10 clear photos for identity preservation',
  className,
  upload: externalUpload,
  ...options
}: ImageUploadProps) {
  const internalUpload = useImageUpload(options)
  const upload = externalUpload ?? internalUpload

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (upload.canAddMore) upload.setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    upload.setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    upload.setIsDragging(false)
    if (e.dataTransfer.files.length) upload.addFiles(e.dataTransfer.files)
  }

  const activeCount = upload.files.filter((f) => f.status !== 'error').length

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">{title}</h2>
          <p className="text-xs text-zinc-500 dark:text-white/45">{description}</p>
        </div>
        <span className="shrink-0 rounded-md bg-violet-500/10 px-2 py-0.5 text-xs font-medium text-violet-700 dark:text-violet-300">
          {activeCount}/{upload.maxFiles}
        </span>
      </div>

      <UploadErrorList errors={upload.errors} onDismiss={upload.clearErrors} />

      <ImageUploadZone
        isDragging={upload.isDragging}
        disabled={!upload.canAddMore || upload.isUploading}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onFileSelect={(files) => upload.addFiles(files)}
      />

      <ImageUploadPreview
        files={upload.files}
        maxFiles={upload.maxFiles}
        canAddMore={upload.canAddMore && !upload.isUploading}
        onRemove={upload.removeFile}
        onAddMore={(files) => upload.addFiles(files)}
      />
    </div>
  )
}

export { useImageUpload }
