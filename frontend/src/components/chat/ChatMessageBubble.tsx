import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Download,
  Expand,
  Loader2,
  RefreshCw,
  Sparkles,
  User,
} from 'lucide-react'
import type { ChatMessage } from '../../lib/api'
import { cn } from '../../lib/utils'

interface ChatMessageBubbleProps {
  message: ChatMessage
  onRegenerate?: (generationId: string) => void
  onVariation?: (generationId: string) => void
}

const STAGE_LABELS: Record<string, string> = {
  pending: 'Queued',
  uploading_image: 'Uploading',
  detecting_face: 'Detecting face',
  extracting_identity: 'Extracting identity',
  generating_photo: 'Generating',
  upscaling_image: 'Upscaling',
  completed: 'Complete',
  failed: 'Failed',
  cancelled: 'Cancelled',
}

export function ChatMessageBubble({ message, onRegenerate }: ChatMessageBubbleProps) {
  const [expanded, setExpanded] = useState(false)
  const isUser = message.role === 'user'
  const isGenerating =
    message.generation_status &&
    !['completed', 'failed', 'cancelled'].includes(message.generation_status)

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('flex gap-3 px-4 py-3', isUser ? 'justify-end' : 'justify-start')}
    >
      {!isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600">
          <Sparkles className="h-4 w-4 text-white" />
        </div>
      )}

      <div className={cn('max-w-[85%] space-y-2', isUser && 'order-first')}>
        <div
          className={cn(
            'rounded-2xl px-4 py-3 text-sm leading-relaxed',
            isUser
              ? 'bg-violet-600 text-white'
              : 'border border-black/8 bg-white/80 text-zinc-800 dark:border-white/10 dark:bg-white/5 dark:text-white/90',
          )}
        >
          {message.content}
        </div>

        {isGenerating && (
          <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-white/50">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-500" />
            <span>
              {STAGE_LABELS[message.generation_status!] || 'Processing'}...
              {message.generation_progress != null && ` ${message.generation_progress}%`}
            </span>
          </div>
        )}

        {message.result_url && (
          <div className="overflow-hidden rounded-2xl border border-black/8 dark:border-white/10">
            <img
              src={message.result_url}
              alt="Generated"
              className="max-h-[480px] w-full cursor-pointer object-contain"
              onClick={() => setExpanded(true)}
            />
            <div className="flex gap-2 border-t border-black/8 bg-black/[0.02] p-2 dark:border-white/10 dark:bg-white/[0.02]">
              <a
                href={message.result_url}
                download
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-zinc-600 hover:bg-black/5 dark:text-white/60 dark:hover:bg-white/5"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-zinc-600 hover:bg-black/5 dark:text-white/60 dark:hover:bg-white/5"
              >
                <Expand className="h-3.5 w-3.5" />
                Expand
              </button>
              {message.generation_id && onRegenerate && (
                <button
                  type="button"
                  onClick={() => onRegenerate(message.generation_id!)}
                  className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-zinc-600 hover:bg-black/5 dark:text-white/60 dark:hover:bg-white/5"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Regenerate
                </button>
              )}
            </div>
          </div>
        )}

        {message.generation_status === 'failed' && (
          <p className="text-xs text-red-500">
            {message.content.startsWith('Generation failed')
              ? message.content
              : 'Generation failed. Try again or check your Gemini API billing/quota.'}
          </p>
        )}
      </div>

      {isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-200 dark:bg-white/10">
          <User className="h-4 w-4 text-zinc-600 dark:text-white/60" />
        </div>
      )}

      {expanded && message.result_url && (
        <button
          type="button"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setExpanded(false)}
        >
          <img
            src={message.result_url}
            alt="Expanded"
            className="max-h-[90vh] max-w-[90vw] rounded-xl object-contain"
          />
        </button>
      )}
    </motion.div>
  )
}
