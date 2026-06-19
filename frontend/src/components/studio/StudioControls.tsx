import { motion } from 'framer-motion'
import { Camera, ChevronDown, Settings2 } from 'lucide-react'
import { useState } from 'react'
import type { StudioSettings } from '../../types/studio'
import type { GenerationStage } from '../../types/generation'
import { GenerationWorkflow } from './GenerationWorkflow'
import { cn } from '../../lib/utils'
import { Button } from '../ui/Button'

interface StudioControlsProps {
  canGenerate: boolean
  isGenerating: boolean
  currentStage: GenerationStage | null
  stageProgress: number
  overallProgress: number
  settings: StudioSettings
  onSettingsChange: (partial: Partial<StudioSettings>) => void
  onGenerate: () => void
  onCancel?: () => void
}

export function StudioControls({
  canGenerate,
  isGenerating,
  currentStage,
  stageProgress,
  overallProgress,
  settings,
  onSettingsChange,
  onGenerate,
  onCancel,
}: StudioControlsProps) {
  const [showAdvanced, setShowAdvanced] = useState(false)

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => setShowAdvanced(!showAdvanced)}
        disabled={isGenerating}
        className="flex w-full items-center justify-between rounded-lg px-1 py-1 text-xs text-zinc-500 transition hover:text-zinc-800 disabled:opacity-50 dark:text-white/50 dark:hover:text-white/80"
      >
        <span className="flex items-center gap-1.5">
          <Settings2 className="h-3.5 w-3.5" />
          Advanced
        </span>
        <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', showAdvanced && 'rotate-180')} />
      </button>

      <motion.div
        initial={false}
        animate={{ height: showAdvanced && !isGenerating ? 'auto' : 0, opacity: showAdvanced && !isGenerating ? 1 : 0 }}
        className="overflow-hidden"
      >
        <div className="space-y-3 rounded-xl border border-black/8 bg-black/[0.02] p-3 dark:border-white/8 dark:bg-white/[0.02]">
          <div>
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="text-zinc-600 dark:text-white/60">Identity</span>
              <span className="font-medium text-violet-600 dark:text-violet-300">{settings.identityStrength}%</span>
            </div>
            <input
              type="range"
              min={50}
              max={100}
              value={settings.identityStrength}
              onChange={(e) => onSettingsChange({ identityStrength: Number(e.target.value) })}
              className="h-1 w-full cursor-pointer appearance-none rounded-full bg-black/10 accent-violet-500 dark:bg-white/10"
            />
          </div>

          <div>
            <p className="mb-1.5 text-xs text-zinc-600 dark:text-white/60">Style</p>
            <div className="grid grid-cols-3 gap-1.5">
              {(['dslr', 'portrait', 'cinematic'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onSettingsChange({ style: s })}
                  className={cn(
                    'rounded-lg border py-1.5 text-[11px] font-medium capitalize transition',
                    settings.style === s
                      ? 'border-violet-500/40 bg-violet-500/15 text-violet-600 dark:text-violet-300'
                      : 'border-black/10 text-zinc-500 hover:border-black/20 dark:border-white/10 dark:text-white/45 dark:hover:border-white/20',
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs text-zinc-600 dark:text-white/60">Aspect Ratio</p>
            <div className="grid grid-cols-4 gap-1.5">
              {(['1:1', '4:3', '16:9', '9:16'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => onSettingsChange({ aspectRatio: r })}
                  className={cn(
                    'rounded-lg border py-1.5 text-[11px] font-medium transition',
                    settings.aspectRatio === r
                      ? 'border-violet-500/40 bg-violet-500/15 text-violet-600 dark:text-violet-300'
                      : 'border-black/10 text-zinc-500 hover:border-black/20 dark:border-white/10 dark:text-white/45 dark:hover:border-white/20',
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {isGenerating && currentStage ? (
        <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-3 dark:bg-violet-500/10">
          <GenerationWorkflow
            currentStage={currentStage}
            stageProgress={stageProgress}
            overallProgress={overallProgress}
            variant="compact"
          />
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="mt-3 w-full text-center text-[11px] text-zinc-500 hover:text-red-500 dark:text-white/40 dark:hover:text-red-400"
            >
              Cancel generation
            </button>
          )}
        </div>
      ) : (
        <Button
          size="lg"
          className="w-full"
          disabled={!canGenerate}
          onClick={onGenerate}
        >
          <Camera className="h-4 w-4" />
          Generate
          <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px]">1 credit</span>
        </Button>
      )}

      {!canGenerate && !isGenerating && (
        <p className="text-center text-[11px] text-zinc-400 dark:text-white/35">
          Upload photos and enter a prompt to generate
        </p>
      )}
    </div>
  )
}
