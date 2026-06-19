import { Sparkles, Wand2 } from 'lucide-react'
import { useState } from 'react'

const SUGGESTIONS = [
  'Professional headshot in a modern office',
  'Holding a golden retriever puppy at home',
  'LinkedIn photo with navy blazer',
  'Golden hour travel portrait outdoors',
]

interface StudioPromptProps {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

export function StudioPrompt({ value, onChange, disabled }: StudioPromptProps) {
  const [focused, setFocused] = useState(false)

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Wand2 className="h-4 w-4 text-violet-400" />
        <h2 className="text-sm font-semibold text-white">Prompt</h2>
      </div>

      <div
        className={`rounded-xl border transition-all duration-200 ${
          focused
            ? 'border-violet-500/40 bg-white/[0.04] shadow-[0_0_0_3px_rgba(139,92,246,0.12)]'
            : 'border-white/10 bg-white/[0.02]'
        }`}
      >
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          disabled={disabled}
          placeholder="Describe the photo you want to create…"
          rows={4}
          className="w-full resize-none bg-transparent px-3.5 py-3 text-sm leading-relaxed text-white placeholder:text-white/30 focus:outline-none disabled:opacity-50"
        />
        <div className="flex items-center justify-between border-t border-white/8 px-3.5 py-2">
          <span className="text-[11px] text-white/30">{value.length}/500</span>
          <button
            type="button"
            disabled={disabled}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-violet-300 transition hover:bg-violet-500/10 disabled:opacity-50"
          >
            <Sparkles className="h-3 w-3" />
            Enhance
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            disabled={disabled}
            onClick={() => onChange(s)}
            className="rounded-full border border-white/8 bg-white/[0.03] px-2.5 py-1 text-[11px] text-white/50 transition hover:border-violet-500/25 hover:bg-violet-500/10 hover:text-violet-200 disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}
