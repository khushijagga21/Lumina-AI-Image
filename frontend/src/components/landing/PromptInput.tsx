import { useState } from 'react'
import { Sparkles, Wand2 } from 'lucide-react'
import { FadeIn } from '../ui/FadeIn'
import { GlassCard } from '../ui/GlassCard'

const SUGGESTIONS = [
  'Professional headshot in a modern office with soft window light',
  'Casual photo holding a golden retriever puppy in my living room',
  'Travel portrait at a Paris café during golden hour',
  'LinkedIn profile photo with navy blazer and confident smile',
]

interface PromptInputProps {
  value: string
  onChange: (value: string) => void
}

export function PromptInput({ value, onChange }: PromptInputProps) {
  const [focused, setFocused] = useState(false)

  return (
    <FadeIn delay={0.1}>
      <GlassCard className="p-6">
        <div className="mb-4 flex items-center gap-2">
          <Wand2 className="h-5 w-5 text-violet-400" />
          <h3 className="text-lg font-semibold text-white">Describe Your Photo</h3>
        </div>

        <div
          className={`relative rounded-xl border transition-all duration-300 ${
            focused ? 'border-violet-500/50 bg-white/[0.04] shadow-lg shadow-violet-500/10' : 'border-white/10 bg-white/[0.02]'
          }`}
        >
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="Create a professional photo of me holding a golden retriever puppy in my living room..."
            rows={4}
            className="w-full resize-none bg-transparent px-4 py-4 text-sm leading-relaxed text-white placeholder:text-white/30 focus:outline-none"
          />
          <div className="flex items-center justify-between border-t border-white/10 px-4 py-2">
            <span className="text-xs text-white/30">{value.length} / 500</span>
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-violet-300 transition hover:bg-violet-500/10"
            >
              <Sparkles className="h-3 w-3" />
              Enhance prompt
            </button>
          </div>
        </div>

        <div className="mt-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-white/40">
            Try these prompts
          </p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onChange(suggestion)}
                className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-left text-xs text-white/60 transition hover:border-violet-500/30 hover:bg-violet-500/10 hover:text-violet-200"
              >
                {suggestion.length > 50 ? `${suggestion.slice(0, 50)}…` : suggestion}
              </button>
            ))}
          </div>
        </div>
      </GlassCard>
    </FadeIn>
  )
}
