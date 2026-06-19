import { useCallback, useRef, useState } from 'react'
import {
  GENERATION_WORKFLOW_STEPS,
  getStageProgress,
  type GenerationStage,
} from '../types/generation'

export interface GenerationWorkflowState {
  isRunning: boolean
  currentStage: GenerationStage | null
  stageProgress: number
  overallProgress: number
}

const INITIAL_STATE: GenerationWorkflowState = {
  isRunning: false,
  currentStage: null,
  stageProgress: 0,
  overallProgress: 0,
}

async function animateStage(
  stage: GenerationStage,
  durationMs: number,
  onTick: (stageProgress: number, overall: number) => void,
  signal: AbortSignal,
): Promise<void> {
  const start = Date.now()
  const tick = () => {
    if (signal.aborted) return
    const elapsed = Date.now() - start
    const stageProgress = Math.min(100, Math.round((elapsed / durationMs) * 100))
    const overall = getStageProgress(stage, stageProgress)
    onTick(stageProgress, overall)
    if (stageProgress < 100) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, durationMs)
    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    })
  })
}

export function useGenerationWorkflow() {
  const [state, setState] = useState<GenerationWorkflowState>(INITIAL_STATE)
  const abortRef = useRef<AbortController | null>(null)

  const runWorkflow = useCallback(async (): Promise<boolean> => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setState({
      isRunning: true,
      currentStage: 'uploading_image',
      stageProgress: 0,
      overallProgress: 0,
    })

    try {
      for (const step of GENERATION_WORKFLOW_STEPS) {
        if (controller.signal.aborted) return false

        setState((prev) => ({
          ...prev,
          currentStage: step.id,
          stageProgress: 0,
        }))

        await animateStage(
          step.id,
          step.durationMs,
          (stageProgress, overallProgress) => {
            setState((prev) => ({
              ...prev,
              stageProgress,
              overallProgress,
            }))
          },
          controller.signal,
        )
      }

      setState({
        isRunning: false,
        currentStage: 'complete',
        stageProgress: 100,
        overallProgress: 100,
      })
      return true
    } catch {
      if (!controller.signal.aborted) {
        setState(INITIAL_STATE)
      }
      return false
    }
  }, [])

  const reset = useCallback(() => {
    abortRef.current?.abort()
    setState(INITIAL_STATE)
  }, [])

  const cancel = useCallback(() => {
    abortRef.current?.abort()
    setState(INITIAL_STATE)
  }, [])

  return {
    ...state,
    runWorkflow,
    reset,
    cancel,
  }
}
