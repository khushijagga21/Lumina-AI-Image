import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import type { GenerationStage } from '../../types/generation'
import { GENERATION_WORKFLOW_STEPS } from '../../types/generation'
import { GenerationWorkflow } from './GenerationWorkflow'
import { cn } from '../../lib/utils'

interface GenerationWorkflowPanelProps {
  currentStage: GenerationStage | null
  stageProgress: number
  overallProgress: number
  className?: string
}

export function GenerationWorkflowPanel({
  currentStage,
  stageProgress,
  overallProgress,
  className,
}: GenerationWorkflowPanelProps) {
  const activeStep = GENERATION_WORKFLOW_STEPS.find((s) => s.id === currentStage)

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className={cn(
        'relative overflow-hidden rounded-2xl border border-violet-500/20 bg-violet-500/[0.04] p-5 sm:p-6',
        className,
      )}
    >
      <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-violet-500/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-purple-500/10 blur-2xl" />

      <div className="relative flex items-center gap-3 mb-5">
        <motion.div
          animate={{ rotate: [0, 5, -5, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/25"
        >
          <Sparkles className="h-5 w-5 text-white" />
        </motion.div>
        <div>
          <p className="text-sm font-semibold text-zinc-900 dark:text-white">
            AI Generation Pipeline
          </p>
          <p className="text-xs text-zinc-500 dark:text-white/40">
            {activeStep?.description ?? 'Preparing…'}
          </p>
        </div>
      </div>

      <GenerationWorkflow
        currentStage={currentStage}
        stageProgress={stageProgress}
        overallProgress={overallProgress}
        variant="full"
      />
    </motion.div>
  )
}
