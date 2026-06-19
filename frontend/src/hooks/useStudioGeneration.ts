import { useCallback, useState } from 'react'
import { useImageUpload } from './useImageUpload'
import { useApiAuth } from './useApiAuth'
import {
  generationApi,
  streamGeneration,
  uploadsApi,
  type GenerationSettings,
} from '../lib/api'
import { ApiError } from '../lib/api/client'
import type { GenerationStage } from '../types/generation'
import type { Generation, StudioSettings } from '../types/studio'

const DEFAULT_SETTINGS: StudioSettings = {
  identityStrength: 85,
  style: 'dslr',
  aspectRatio: '4:3',
}

function toApiSettings(settings: StudioSettings): GenerationSettings {
  return {
    identity_strength: settings.identityStrength,
    style: settings.style,
    aspect_ratio: settings.aspectRatio,
  }
}

export function useStudioGeneration() {
  const { ready: apiReady } = useApiAuth()
  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_SETTINGS)
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentStage, setCurrentStage] = useState<GenerationStage | null>(null)
  const [stageProgress, setStageProgress] = useState(0)
  const [overallProgress, setOverallProgress] = useState(0)
  const [activeGeneration, setActiveGeneration] = useState<Generation | null>(null)
  const [recentGenerations, setRecentGenerations] = useState<Generation[]>([])

  const imageUpload = useImageUpload({
    maxFiles: 10,
    onUpload: async (file, onProgress) => {
      if (!apiReady) {
        throw new Error('API not connected. Start the backend and refresh the page.')
      }
      onProgress(25)
      const result = await uploadsApi.upload(file)
      onProgress(100)
      return result.id
    },
  })

  const canGenerate =
    apiReady &&
    imageUpload.completedFiles.length > 0 &&
    imageUpload.completedFiles.every((f) => f.serverId) &&
    !isGenerating &&
    !imageUpload.isUploading

  const generate = useCallback(
    async (prompt: string): Promise<boolean> => {
      const trimmed = prompt.trim()
      if (!trimmed || trimmed.length <= 10 || isGenerating || imageUpload.isUploading) {
        return false
      }

      if (!apiReady) {
        setError('API not connected. Start the backend and refresh the page.')
        return false
      }

      const uploadIds = imageUpload.completedFiles
        .map((f) => f.serverId)
        .filter((id): id is string => Boolean(id))

      if (uploadIds.length === 0) {
        setError('Wait for your photos to finish uploading, then try again.')
        return false
      }

      setError(null)
      setIsGenerating(true)
      setCurrentStage('uploading_image')
      setStageProgress(0)
      setOverallProgress(0)

      const pending: Generation = {
        id: crypto.randomUUID(),
        prompt: trimmed,
        imageUrl: '',
        createdAt: new Date(),
        status: 'generating',
      }
      setActiveGeneration(pending)

      try {
        const gen = await generationApi.create(trimmed, uploadIds, toApiSettings(settings))

        for await (const event of streamGeneration(gen.id)) {
          const status = String(event.status || '')
          const progress = Number(event.progress ?? 0)

          if (status && status !== 'failed' && status !== 'cancelled') {
            setCurrentStage(status as GenerationStage)
            setOverallProgress(progress)
            setStageProgress(Math.min(100, Math.max(10, progress % 25 === 0 ? 50 : progress)))
          }

          if (status === 'completed') {
            const resultUrl = String(event.result_url || '')
            const completed: Generation = {
              ...pending,
              id: gen.id,
              imageUrl: resultUrl,
              status: 'completed',
            }
            setActiveGeneration(completed)
            setRecentGenerations((prev) => [completed, ...prev].slice(0, 12))
            setCurrentStage('complete')
            setOverallProgress(100)
            setStageProgress(100)
            setIsGenerating(false)
            return true
          }

          if (status === 'failed') {
            throw new ApiError(String(event.error || 'Generation failed'), 500)
          }
        }

        setIsGenerating(false)
        return false
      } catch (err) {
        setActiveGeneration(null)
        setCurrentStage(null)
        setIsGenerating(false)
        if (err instanceof ApiError) {
          setError(String(err.detail || err.message))
        } else if (err instanceof Error) {
          setError(err.message)
        } else {
          setError('Generation failed')
        }
        return false
      }
    },
    [apiReady, imageUpload.completedFiles, imageUpload.isUploading, isGenerating, settings],
  )

  const cancel = useCallback(() => {
    setIsGenerating(false)
    setCurrentStage(null)
    setActiveGeneration(null)
  }, [])

  const updateSettings = useCallback((partial: Partial<StudioSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }))
  }, [])

  return {
    apiReady,
    imageUpload,
    settings,
    updateSettings,
    generate,
    cancel,
    isGenerating,
    error,
    currentStage,
    stageProgress,
    overallProgress,
    activeGeneration,
    recentGenerations,
    canGenerate,
  }
}
