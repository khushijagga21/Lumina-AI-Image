import { useCallback, useState } from 'react'
import { useStudioGeneration } from './useStudioGeneration'
import type { Generation } from '../types/studio'

export function useStudio() {
  const studio = useStudioGeneration()
  const [prompt, setPrompt] = useState('')

  const canGenerate =
    studio.canGenerate && prompt.trim().length > 10

  const generate = useCallback(async () => {
    if (!canGenerate) return
    await studio.generate(prompt.trim())
  }, [canGenerate, prompt, studio])

  const selectGeneration = useCallback(
    (gen: Generation) => {
      setPrompt(gen.prompt)
    },
    [],
  )

  return {
    imageUpload: studio.imageUpload,
    workflow: {
      isRunning: studio.isGenerating,
      currentStage: studio.currentStage,
      stageProgress: studio.stageProgress,
      overallProgress: studio.overallProgress,
      runWorkflow: generate,
      reset: studio.cancel,
      cancel: studio.cancel,
    },
    prompt,
    setPrompt,
    isGenerating: studio.isGenerating,
    activeGeneration: studio.activeGeneration,
    recentGenerations: studio.recentGenerations,
    settings: studio.settings,
    updateSettings: studio.updateSettings,
    canGenerate,
    generate,
    selectGeneration,
    error: studio.error,
  }
}
