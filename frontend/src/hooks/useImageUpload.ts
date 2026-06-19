import { useCallback, useEffect, useRef, useState } from 'react'
import {
  DEFAULT_MAX_FILES,
  DEFAULT_MAX_SIZE_BYTES,
  validateImageDimensions,
  validateImageFile,
} from '../lib/imageValidation'
import type { ImageUploadConfig, UploadFileItem } from '../types/upload'

export interface UseImageUploadOptions extends ImageUploadConfig {
  /** Custom upload handler. Return server id when upload succeeds. */
  onUpload?: (file: File, onProgress: (progress: number) => void) => Promise<string | void>
  simulateUploadMs?: number
}

async function defaultSimulatedUpload(
  onProgress: (progress: number) => void,
  durationMs: number,
): Promise<void> {
  const steps = 10
  const delay = durationMs / steps
  for (let i = 1; i <= steps; i++) {
    await new Promise((r) => setTimeout(r, delay))
    onProgress(Math.round((i / steps) * 100))
  }
}

export function useImageUpload(options: UseImageUploadOptions = {}) {
  const {
    maxFiles = DEFAULT_MAX_FILES,
    maxSizeBytes = DEFAULT_MAX_SIZE_BYTES,
    onUpload,
    simulateUploadMs = 800,
  } = options

  const [files, setFiles] = useState<UploadFileItem[]>([])
  const [errors, setErrors] = useState<string[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const filesRef = useRef(files)
  filesRef.current = files

  const revokePreview = useCallback((preview: string) => {
    URL.revokeObjectURL(preview)
  }, [])

  const updateFile = useCallback((id: string, patch: Partial<UploadFileItem>) => {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)))
  }, [])

  const processFile = useCallback(
    async (file: File) => {
      const id = crypto.randomUUID()
      const preview = URL.createObjectURL(file)

      const item: UploadFileItem = {
        id,
        file,
        preview,
        progress: 0,
        status: 'validating',
      }

      setFiles((prev) => [...prev, item])

      const basic = validateImageFile(file, maxSizeBytes)
      if (!basic.valid) {
        updateFile(id, { status: 'error', error: basic.error, progress: 0 })
        setErrors((prev) => [...prev, basic.error!])
        return
      }

      const dimensions = await validateImageDimensions(file)
      if (!dimensions.valid) {
        updateFile(id, { status: 'error', error: dimensions.error, progress: 0 })
        setErrors((prev) => [...prev, dimensions.error!])
        return
      }

      updateFile(id, { status: 'uploading', progress: 0 })

      try {
        const uploadFn = onUpload ?? ((_, onProgress) =>
          defaultSimulatedUpload(onProgress, simulateUploadMs).then(() => undefined))

        const serverId = await uploadFn(file, (progress) => {
          updateFile(id, { progress, status: progress >= 100 ? 'complete' : 'uploading' })
        })

        updateFile(id, {
          progress: 100,
          status: 'complete',
          serverId: serverId || undefined,
        })
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Upload failed'
        updateFile(id, { status: 'error', error: message, progress: 0 })
        setErrors((prev) => [...prev, message])
      }
    },
    [maxSizeBytes, onUpload, simulateUploadMs, updateFile],
  )

  const addFiles = useCallback(
    async (incoming: FileList | File[]) => {
      setErrors([])
      const list = Array.from(incoming)
      const currentCount = filesRef.current.filter((f) => f.status !== 'error').length
      const remaining = maxFiles - currentCount

      if (remaining <= 0) {
        setErrors([`Maximum ${maxFiles} images allowed.`])
        return
      }

      const toProcess = list.slice(0, remaining)
      if (list.length > remaining) {
        setErrors((prev) => [
          ...prev,
          `Only ${remaining} more image${remaining === 1 ? '' : 's'} can be added.`,
        ])
      }

      await Promise.all(toProcess.map(processFile))
    },
    [maxFiles, processFile],
  )

  const removeFile = useCallback(
    (id: string) => {
      setFiles((prev) => {
        const target = prev.find((f) => f.id === id)
        if (target) revokePreview(target.preview)
        return prev.filter((f) => f.id !== id)
      })
    },
    [revokePreview],
  )

  const clearErrors = useCallback(() => setErrors([]), [])

  const clearAll = useCallback(() => {
    filesRef.current.forEach((f) => revokePreview(f.preview))
    setFiles([])
    setErrors([])
  }, [revokePreview])

  useEffect(() => {
    return () => {
      filesRef.current.forEach((f) => URL.revokeObjectURL(f.preview))
    }
  }, [])

  const completedFiles = files.filter((f) => f.status === 'complete')
  const isUploading = files.some((f) => f.status === 'uploading' || f.status === 'validating')
  const canAddMore = files.filter((f) => f.status !== 'error').length < maxFiles

  return {
    files,
    completedFiles,
    errors,
    isDragging,
    setIsDragging,
    isUploading,
    canAddMore,
    maxFiles,
    addFiles,
    removeFile,
    clearErrors,
    clearAll,
  }
}
