import type { LucideIcon } from 'lucide-react'
import {
  CheckCircle2,
  Fingerprint,
  Maximize2,
  ScanFace,
  Sparkles,
  Upload,
} from 'lucide-react'

export type GenerationStage =
  | 'uploading_image'
  | 'detecting_face'
  | 'extracting_identity'
  | 'generating_photo'
  | 'upscaling_image'
  | 'complete'

export interface WorkflowStep {
  id: GenerationStage
  label: string
  description: string
  icon: LucideIcon
  durationMs: number
}

export const GENERATION_WORKFLOW_STEPS: WorkflowStep[] = [
  {
    id: 'uploading_image',
    label: 'Uploading image',
    description: 'Sending reference photos to secure storage',
    icon: Upload,
    durationMs: 1200,
  },
  {
    id: 'detecting_face',
    label: 'Detecting face',
    description: 'Locating facial landmarks and geometry',
    icon: ScanFace,
    durationMs: 1500,
  },
  {
    id: 'extracting_identity',
    label: 'Extracting identity',
    description: 'Building InstantID embedding from your features',
    icon: Fingerprint,
    durationMs: 1800,
  },
  {
    id: 'generating_photo',
    label: 'Generating photo',
    description: 'FLUX.1 Kontext rendering your scene',
    icon: Sparkles,
    durationMs: 3500,
  },
  {
    id: 'upscaling_image',
    label: 'Upscaling image',
    description: 'Enhancing resolution and fine details',
    icon: Maximize2,
    durationMs: 1500,
  },
  {
    id: 'complete',
    label: 'Complete',
    description: 'Your photo is ready',
    icon: CheckCircle2,
    durationMs: 600,
  },
]

export const ACTIVE_STAGES = GENERATION_WORKFLOW_STEPS.filter((s) => s.id !== 'complete')

export function getStageIndex(stage: GenerationStage): number {
  return GENERATION_WORKFLOW_STEPS.findIndex((s) => s.id === stage)
}

export function getStageProgress(stage: GenerationStage, stageProgress: number): number {
  const idx = getStageIndex(stage)
  if (idx < 0) return 0

  const totalDuration = GENERATION_WORKFLOW_STEPS.reduce((sum, s) => sum + s.durationMs, 0)
  let completedWeight = 0
  for (let i = 0; i < idx; i++) {
    completedWeight += GENERATION_WORKFLOW_STEPS[i].durationMs
  }
  const currentWeight = GENERATION_WORKFLOW_STEPS[idx].durationMs * (stageProgress / 100)
  return Math.min(100, Math.round(((completedWeight + currentWeight) / totalDuration) * 100))
}

export function getStepStatus(
  stepId: GenerationStage,
  currentStage: GenerationStage,
): 'pending' | 'active' | 'complete' {
  const stepIdx = getStageIndex(stepId)
  const currentIdx = getStageIndex(currentStage)
  if (currentStage === 'complete' && stepId !== 'complete') return 'complete'
  if (stepIdx < currentIdx) return 'complete'
  if (stepIdx === currentIdx) return 'active'
  return 'pending'
}
