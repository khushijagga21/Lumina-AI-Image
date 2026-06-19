import { Camera } from 'lucide-react'
import { FadeIn } from '../ui/FadeIn'
import { ImageUpload } from '../upload/ImageUpload'
import { PromptInput } from './PromptInput'
import { GenerateButton } from './GenerateButton'
import { useStudioGeneration } from '../../hooks/useStudioGeneration'

interface StudioSectionProps {
  prompt: string
  setPrompt: (value: string) => void
}

export function StudioSection({ prompt, setPrompt }: StudioSectionProps) {
  const studio = useStudioGeneration()

  return (
    <section id="studio" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-white/60">
              <Camera className="h-3.5 w-3.5 text-violet-400" />
              Studio
            </div>
            <h2 className="mt-6 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Generate your first
              <br />
              <span className="text-gradient">photo in seconds</span>
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-white/50">
              Upload reference photos, write your prompt, and hit generate. Adjust identity strength for maximum facial accuracy.
            </p>
          </div>
        </FadeIn>

        <div className="mt-14 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <FadeIn>
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6">
                <ImageUpload upload={studio.imageUpload} />
              </div>
            </FadeIn>
          </div>
          <div className="space-y-6 lg:col-span-5">
            <PromptInput value={prompt} onChange={setPrompt} />
            <GenerateButton prompt={prompt} studio={studio} />
          </div>
        </div>
      </div>
    </section>
  )
}
