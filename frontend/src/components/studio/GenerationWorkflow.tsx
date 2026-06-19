import { motion, AnimatePresence } from 'framer-motion'
import { Check, Loader2 } from 'lucide-react'
import {
  GENERATION_WORKFLOW_STEPS,
  getStepStatus,
  type GenerationStage,
} from '../../types/generation'
import { cn } from '../../lib/utils'

interface GenerationWorkflowProps {
  currentStage: GenerationStage | null
  stageProgress: number
  overallProgress: number
  variant?: 'full' | 'compact'
  className?: string
}

export function GenerationWorkflow({
  currentStage,
  stageProgress,
  overallProgress,
  variant = 'full',
  className,
}: GenerationWorkflowProps) {
  if (!currentStage) return null

  const activeStep = GENERATION_WORKFLOW_STEPS.find((s) => s.id === currentStage)

  return (
    <div className={cn('w-full', className)}>
      {/* Overall progress bar */}
      <div className="mb-5">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-zinc-700 dark:text-white/70">
            {activeStep?.label ?? 'Processing'}
          </span>
          <span className="tabular-nums text-violet-600 dark:text-violet-300">
            {overallProgress}%
          </span>
        </div>
        <div className="relative h-2 overflow-hidden rounded-full bg-black/8 dark:bg-white/10">
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-violet-600 via-purple-500 to-violet-400"
            initial={{ width: 0 }}
            animate={{ width: `${overallProgress}%` }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          />
          <motion.div
            className="absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-white/30 to-transparent"
            animate={{ x: ['-100%', '400%'] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          />
        </div>
        {activeStep && variant === 'full' && (
          <p className="mt-2 text-[11px] text-zinc-500 dark:text-white/40">
            {activeStep.description}
          </p>
        )}
      </div>

      {/* Step list */}
      <div
        className={cn(
          variant === 'compact' ? 'space-y-2' : 'space-y-1',
        )}
      >
        {GENERATION_WORKFLOW_STEPS.map((step, i) => {
          const status = getStepStatus(step.id, currentStage)
          const Icon = step.icon
          const isActive = status === 'active'
          const isComplete = status === 'complete'

          return (
            <motion.div
              key={step.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors',
                isActive && 'bg-violet-500/10 dark:bg-violet-500/15',
                isComplete && 'opacity-60',
                status === 'pending' && 'opacity-35',
              )}
            >
              <div
                className={cn(
                  'relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all',
                  isActive && 'border-violet-500/40 bg-violet-500/20 shadow-lg shadow-violet-500/20',
                  isComplete && 'border-emerald-500/30 bg-emerald-500/15',
                  status === 'pending' && 'border-black/10 bg-black/[0.03] dark:border-white/10 dark:bg-white/[0.03]',
                )}
              >
                <AnimatePresence mode="wait">
                  {isComplete ? (
                    <motion.div
                      key="check"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                    >
                      <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    </motion.div>
                  ) : isActive ? (
                    <motion.div
                      key="active"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="relative"
                    >
                      <Icon className="h-4 w-4 text-violet-600 dark:text-violet-300" />
                      <motion.span
                        className="absolute -inset-1 rounded-xl border border-violet-500/50"
                        animate={{ scale: [1, 1.15, 1], opacity: [0.6, 0, 0.6] }}
                        transition={{ duration: 1.8, repeat: Infinity }}
                      />
                    </motion.div>
                  ) : (
                    <motion.div key="pending" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                      <Icon className="h-4 w-4 text-zinc-400 dark:text-white/30" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    'text-sm font-medium',
                    isActive ? 'text-zinc-900 dark:text-white' : 'text-zinc-600 dark:text-white/60',
                  )}
                >
                  {step.label}
                </p>
                {variant === 'full' && isActive && step.id !== 'complete' && (
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-black/8 dark:bg-white/10">
                    <motion.div
                      className="h-full rounded-full bg-violet-500"
                      animate={{ width: `${stageProgress}%` }}
                      transition={{ duration: 0.2 }}
                    />
                  </div>
                )}
              </div>

              {isActive && step.id !== 'complete' && (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-violet-500" />
              )}
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
