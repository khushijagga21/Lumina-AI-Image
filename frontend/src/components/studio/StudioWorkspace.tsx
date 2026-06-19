import { Sparkles } from 'lucide-react'
import { ImageUpload } from '../upload/ImageUpload'
import { StudioPrompt } from './StudioPrompt'
import { StudioControls } from './StudioControls'
import { ImagePreview } from './ImagePreview'
import { RecentGenerations } from './RecentGenerations'
import { useStudio } from '../../hooks/useStudio'

interface StudioWorkspaceProps {
  compact?: boolean
}

export function StudioWorkspace({ compact }: StudioWorkspaceProps) {
  const studio = useStudio()

  return (
    <div className={compact ? 'px-4 py-5 sm:px-6 lg:px-8' : ''}>
      {!compact && (
        <div className="border-b border-black/8 bg-white/50 px-4 py-4 dark:border-white/8 dark:bg-surface-950/50 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1600px] items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-white sm:text-xl">
                  Studio
                </h1>
                <span className="hidden rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[10px] font-medium text-violet-600 dark:text-violet-300 sm:inline">
                  FLUX.1 Kontext
                </span>
              </div>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-white/40 sm:text-sm">
                Upload photos, describe your vision, generate DSLR-quality results
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-black/8 bg-black/[0.02] px-3 py-2 dark:border-white/10 dark:bg-white/[0.03]">
              <Sparkles className="h-4 w-4 text-violet-500 dark:text-violet-400" />
              <div className="text-right">
                <p className="text-xs font-medium text-zinc-900 dark:text-white">5 credits</p>
                <p className="text-[10px] text-zinc-500 dark:text-white/40">Free plan</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className={`mx-auto w-full max-w-[1600px] ${compact ? '' : 'flex-1 px-4 py-5 sm:px-6 lg:px-8'}`}>
        {compact && (
          <div className="mb-5 flex items-center justify-between">
            <p className="text-sm text-zinc-500 dark:text-white/40">
              FLUX.1 Kontext · InstantID identity lock
            </p>
            <div className="flex items-center gap-1.5 rounded-lg border border-violet-500/20 bg-violet-500/10 px-2.5 py-1">
              <Sparkles className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
              <span className="text-xs font-medium text-violet-700 dark:text-violet-300">5 credits</span>
            </div>
          </div>
        )}

        <div className="grid h-full gap-5 lg:grid-cols-[minmax(0,380px)_1fr] lg:gap-6">
          <aside className="flex flex-col gap-5 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pr-1">
            <div className="space-y-5 rounded-2xl border border-black/8 bg-black/[0.02] p-4 dark:border-white/10 dark:bg-white/[0.02] sm:p-5">
              <ImageUpload upload={studio.imageUpload} />
              <div className="border-t border-black/8 dark:border-white/8" />
              <StudioPrompt
                value={studio.prompt}
                onChange={studio.setPrompt}
                disabled={studio.isGenerating}
              />
              <div className="border-t border-black/8 dark:border-white/8" />
              <StudioControls
                canGenerate={studio.canGenerate}
                isGenerating={studio.isGenerating}
                currentStage={studio.workflow.currentStage}
                stageProgress={studio.workflow.stageProgress}
                overallProgress={studio.workflow.overallProgress}
                settings={studio.settings}
                onSettingsChange={studio.updateSettings}
                onGenerate={studio.generate}
                onCancel={studio.workflow.cancel}
              />
            </div>
          </aside>

          <div className="flex min-h-0 flex-col gap-5">
            <div className="flex-1 rounded-2xl border border-black/8 bg-black/[0.02] p-4 dark:border-white/10 dark:bg-white/[0.02] sm:p-5">
              <ImagePreview
                generation={studio.activeGeneration}
                isGenerating={studio.isGenerating}
                currentStage={studio.workflow.currentStage}
                stageProgress={studio.workflow.stageProgress}
                overallProgress={studio.workflow.overallProgress}
                aspectRatio={studio.settings.aspectRatio}
              />
            </div>
            <div className="rounded-2xl border border-black/8 bg-black/[0.02] p-4 dark:border-white/10 dark:bg-white/[0.02] sm:p-5">
              <RecentGenerations
                generations={studio.recentGenerations}
                activeId={studio.activeGeneration?.id}
                onSelect={studio.selectGeneration}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
