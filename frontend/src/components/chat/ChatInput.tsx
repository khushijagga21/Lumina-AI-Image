import { useRef, useState } from 'react'
import { AlertCircle, ImagePlus, Loader2, Send, Sparkles, X } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { GenerationSettings } from '../../lib/api'
import type { UploadStatus } from '../../types/upload'

const SUGGESTIONS = [
  'Professional headshot with soft window light',
  'Casual outdoor portrait at golden hour',
  'Cinematic portrait with dramatic lighting',
  'Travel photo at a Paris café',
  'Studio portrait with clean white background',
]

interface ChatInputProps {
  onSend: (content: string) => void
  onAttach: (files: FileList) => void
  attachedPreviews: {
    id: string
    preview: string
    status: UploadStatus
    error?: string
    progress: number
  }[]
  onRemoveAttach: (id: string) => void
  isSending: boolean
  settings: GenerationSettings
  onSettingsChange: (s: Partial<GenerationSettings>) => void
}

export function ChatInput({
  onSend,
  onAttach,
  attachedPreviews,
  onRemoveAttach,
  isSending,
  settings,
  onSettingsChange,
}: ChatInputProps) {
  const [text, setText] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const isUploading = attachedPreviews.some(
    (a) => a.status === 'uploading' || a.status === 'validating',
  )
  const hasUploadError = attachedPreviews.some((a) => a.status === 'error')
  const canSend = text.trim() && !isSending && !isUploading && !hasUploadError

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSend) return
    onSend(text)
    setText('')
  }

  return (
    <div className="border-t border-black/8 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-surface-900/80">
      {attachedPreviews.length === 0 && !text && (
        <div className="flex flex-wrap gap-2 px-4 pt-3">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setText(s)}
              className="rounded-full border border-black/8 bg-black/[0.02] px-3 py-1.5 text-xs text-zinc-600 transition hover:border-violet-500/30 hover:bg-violet-500/10 hover:text-violet-700 dark:border-white/10 dark:text-white/60 dark:hover:text-violet-300"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {attachedPreviews.length > 0 && (
        <div className="flex flex-wrap gap-2 px-4 pt-3">
          {attachedPreviews.map((a) => (
            <div key={a.id} className="relative">
              <img
                src={a.preview}
                alt=""
                className={cn(
                  'h-14 w-14 rounded-lg object-cover',
                  a.status === 'error' && 'opacity-50 ring-2 ring-red-500',
                )}
              />
              {a.status === 'uploading' && (
                <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/40">
                  <Loader2 className="h-5 w-5 animate-spin text-white" />
                </div>
              )}
              {a.status === 'error' && (
                <div
                  className="absolute inset-0 flex items-center justify-center rounded-lg bg-red-500/30"
                  title={a.error}
                >
                  <AlertCircle className="h-5 w-5 text-red-600" />
                </div>
              )}
              <button
                type="button"
                onClick={() => onRemoveAttach(a.id)}
                className="absolute -right-1 -top-1 rounded-full bg-zinc-800 p-0.5 text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {hasUploadError && (
        <p className="px-4 pt-2 text-xs text-red-600 dark:text-red-400">
          Photo upload failed. Remove it and try again, or check that the backend is running.
        </p>
      )}

      <form onSubmit={handleSubmit} className="p-4">
        <div className="mx-auto flex max-w-3xl flex-col gap-2 rounded-2xl border border-black/8 bg-black/[0.02] p-2 dark:border-white/10 dark:bg-white/[0.03]">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Describe the image you want to create..."
            rows={2}
            disabled={isSending}
            className="w-full resize-none bg-transparent px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-white dark:placeholder:text-white/30"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSubmit(e)
              }
            }}
          />

          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) onAttach(e.target.files)
                  e.target.value = ''
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="rounded-lg p-2 text-zinc-500 transition hover:bg-black/5 hover:text-zinc-800 dark:text-white/50 dark:hover:bg-white/5 dark:hover:text-white"
                title="Attach reference photo"
              >
                <ImagePlus className="h-5 w-5" />
              </button>

              <select
                value={settings.style}
                onChange={(e) => onSettingsChange({ style: e.target.value as GenerationSettings['style'] })}
                className="rounded-lg bg-transparent px-2 py-1 text-xs text-zinc-500 dark:text-white/50"
              >
                <option value="dslr">DSLR</option>
                <option value="portrait">Portrait</option>
                <option value="cinematic">Cinematic</option>
              </select>

              <select
                value={settings.aspect_ratio}
                onChange={(e) => onSettingsChange({ aspect_ratio: e.target.value as GenerationSettings['aspect_ratio'] })}
                className="rounded-lg bg-transparent px-2 py-1 text-xs text-zinc-500 dark:text-white/50"
              >
                <option value="1:1">1:1</option>
                <option value="4:3">4:3</option>
                <option value="16:9">16:9</option>
                <option value="9:16">9:16</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={!canSend}
              className={cn(
                'flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition',
                canSend
                  ? 'bg-violet-600 text-white hover:bg-violet-500'
                  : 'bg-zinc-200 text-zinc-400 dark:bg-white/10 dark:text-white/30',
              )}
            >
              {isSending || isUploading ? (
                <Sparkles className="h-4 w-4 animate-pulse" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {isUploading ? 'Uploading…' : 'Generate'}
            </button>
          </div>
        </div>

        <p className="mx-auto mt-2 max-w-3xl text-center text-[10px] text-zinc-400 dark:text-white/30">
          Lumina AI can make mistakes. Attach a reference photo for identity-preserving portraits. 1 credit per image.
        </p>
      </form>
    </div>
  )
}
