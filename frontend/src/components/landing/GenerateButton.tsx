import { Link } from 'react-router-dom'
import { useAuth } from '@clerk/clerk-react'
import { motion } from 'framer-motion'
import { Camera, ChevronDown, Download, Settings2, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../ui/Button'
import { FadeIn } from '../ui/FadeIn'
import { GlassCard } from '../ui/GlassCard'
import { GenerationWorkflow } from '../studio/GenerationWorkflow'
import { cn } from '../../lib/utils'
import type { useStudioGeneration } from '../../hooks/useStudioGeneration'

interface GenerateButtonProps {
  prompt: string
  studio: ReturnType<typeof useStudioGeneration>
}

export function GenerateButton({ prompt, studio }: GenerateButtonProps) {
  const { isSignedIn } = useAuth()
  const [showAdvanced, setShowAdvanced] = useState(false)

  const canGenerate =
    isSignedIn &&
    studio.canGenerate &&
    prompt.trim().length > 10

  const handleGenerate = () => {
    if (!canGenerate) return
    studio.generate(prompt)
  }

  return (
    <FadeIn delay={0.2}>
      <GlassCard className="p-6">
        {!isSignedIn && (
          <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            <Link to="/sign-in" className="font-medium text-amber-100 underline">
              Sign in
            </Link>{' '}
            to generate images with your credits.
          </div>
        )}

        {!studio.apiReady && isSignedIn && (
          <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            Backend not connected. Run .\start-backend.ps1 then restart the frontend.
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          disabled={studio.isGenerating}
          className="mb-4 flex w-full items-center justify-between text-sm text-white/60 transition hover:text-white disabled:opacity-50"
        >
          <span className="flex items-center gap-2">
            <Settings2 className="h-4 w-4" />
            Advanced Settings
          </span>
          <ChevronDown className={cn('h-4 w-4 transition-transform', showAdvanced && 'rotate-180')} />
        </button>

        <motion.div
          initial={false}
          animate={{ height: showAdvanced && !studio.isGenerating ? 'auto' : 0, opacity: showAdvanced && !studio.isGenerating ? 1 : 0 }}
          className="overflow-hidden"
        >
          <div className="mb-6 space-y-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div>
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="text-white/70">Identity Strength</span>
                <span className="font-medium text-violet-300">{studio.settings.identityStrength}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={100}
                value={studio.settings.identityStrength}
                onChange={(e) => studio.updateSettings({ identityStrength: Number(e.target.value) })}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-violet-500"
              />
            </div>

            <div>
              <p className="mb-2 text-sm text-white/70">Photography Style</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'dslr' as const, label: 'DSLR' },
                  { id: 'portrait' as const, label: 'Portrait' },
                  { id: 'cinematic' as const, label: 'Cinematic' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => studio.updateSettings({ style: opt.id })}
                    className={cn(
                      'rounded-lg border py-2 text-xs font-medium transition',
                      studio.settings.style === opt.id
                        ? 'border-violet-500/50 bg-violet-500/15 text-violet-300'
                        : 'border-white/10 text-white/50 hover:border-white/20',
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        <Button
          size="lg"
          className="w-full"
          disabled={!canGenerate}
          loading={studio.isGenerating}
          onClick={handleGenerate}
        >
          {studio.isGenerating ? (
            'Generating your photo…'
          ) : (
            <>
              <Camera className="h-5 w-5" />
              Generate Photo
              <span className="ml-1 rounded-md bg-white/20 px-2 py-0.5 text-xs">1 credit</span>
            </>
          )}
        </Button>

        {!canGenerate && !studio.isGenerating && (
          <p className="mt-3 text-center text-xs text-white/40">
            {!isSignedIn
              ? 'Sign in to generate'
              : 'Upload at least one photo and enter a prompt to generate'}
          </p>
        )}

        {studio.error && (
          <p className="mt-3 text-center text-xs text-red-400">{studio.error}</p>
        )}

        {studio.isGenerating && studio.currentStage && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4">
            <GenerationWorkflow
              currentStage={studio.currentStage}
              stageProgress={studio.stageProgress}
              overallProgress={studio.overallProgress}
              variant="compact"
            />
          </motion.div>
        )}

        {studio.activeGeneration?.status === 'completed' && studio.activeGeneration.imageUrl && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 overflow-hidden rounded-xl border border-emerald-500/30 bg-emerald-500/10"
          >
            <img
              src={studio.activeGeneration.imageUrl}
              alt="Generated result"
              className="w-full object-cover"
            />
            <div className="flex items-center justify-between gap-2 px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-medium text-emerald-200">
                <Sparkles className="h-4 w-4" />
                Your photo is ready
              </p>
              <a
                href={studio.activeGeneration.imageUrl}
                download
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-xs text-white/80 hover:bg-white/15"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>
            </div>
          </motion.div>
        )}
      </GlassCard>
    </FadeIn>
  )
}
