import { useCallback, useRef, useEffect } from 'react'
import { Sparkles } from 'lucide-react'
import { ConversationSidebar } from './ConversationSidebar'
import { ChatMessageBubble } from './ChatMessageBubble'
import { ChatInput } from './ChatInput'
import { useChat } from '../../hooks/useChat'
import { useCredits } from '../../hooks/useCredits'
import { useApiAuth } from '../../hooks/useApiAuth'
import { useImageConfig } from '../../hooks/useImageConfig'
import { ApiError } from '../../lib/api/client'

export function ChatStudio() {
  const { ready: apiReady } = useApiAuth()
  const chat = useChat(apiReady)
  const { credits, refresh: refreshCredits } = useCredits(apiReady)
  const { isDemoMode, providerLabel } = useImageConfig()
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chat.messages])

  const handleAttach = useCallback(
    async (files: FileList) => {
      for (const file of Array.from(files)) {
        const id = crypto.randomUUID()
        const preview = URL.createObjectURL(file)
        chat.setAttachedFiles((prev) => [
          ...prev,
          { id, file, preview, progress: 0, status: 'uploading' as const, serverId: undefined },
        ])

        try {
          const serverId = await chat.uploadFile(file, (p) => {
            chat.setAttachedFiles((prev) =>
              prev.map((f) => (f.id === id ? { ...f, progress: p } : f)),
            )
          })
          chat.setAttachedFiles((prev) =>
            prev.map((f) =>
              f.id === id ? { ...f, progress: 100, status: 'complete' as const, serverId } : f,
            ),
          )
        } catch (err) {
          const message =
            err instanceof ApiError
              ? String(err.detail || err.message)
              : 'Upload failed. Check that the backend is running.'
          chat.setAttachedFiles((prev) =>
            prev.map((f) =>
              f.id === id ? { ...f, status: 'error' as const, error: message } : f,
            ),
          )
        }
      }
    },
    [chat.uploadFile, chat.setAttachedFiles],
  )

  const handleSend = useCallback(
    async (content: string) => {
      await chat.sendMessage(content)
      refreshCredits()
    },
    [chat, refreshCredits],
  )

  const handleRegenerate = useCallback(
    (generationId: string) => {
      const msg = chat.messages.find((m) => m.generation_id === generationId)
      const userMsg = chat.messages[chat.messages.indexOf(msg!) - 1]
      if (userMsg?.role === 'user') {
        chat.sendMessage(userMsg.content, generationId)
        refreshCredits()
      }
    },
    [chat, refreshCredits],
  )

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
      <ConversationSidebar
        conversations={chat.conversations}
        activeId={chat.activeId}
        onSelect={chat.setActiveId}
        onNew={chat.newChat}
        onDelete={chat.deleteChat}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-black/8 px-4 py-3 dark:border-white/10">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-violet-500" />
            <h1 className="text-sm font-semibold text-zinc-900 dark:text-white">
              {chat.conversations.find((c) => c.id === chat.activeId)?.title || 'Lumina AI'}
            </h1>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-violet-500/20 bg-violet-500/10 px-3 py-1.5">
            <span className="text-xs font-medium text-violet-700 dark:text-violet-300">
              {credits?.credits ?? '—'} credits
            </span>
            <span className="text-[10px] text-violet-600/70 dark:text-violet-400/70">
              {credits?.plan ?? 'free'}
            </span>
          </div>
        </div>

        {isDemoMode && (
          <div className="mx-4 mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-800 dark:text-amber-200">
            Demo mode — restart the backend after adding <code className="text-xs">GEMINI_API_KEY</code> to{' '}
            <code className="text-xs">backend/.env</code>.
          </div>
        )}

        {!isDemoMode && providerLabel !== 'Demo' && (
          <div className="mx-4 mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-700 dark:text-emerald-300">
            AI: {providerLabel}. If Gemini quota is blocked, dev fallback still generates images from your prompt
            (reference photos work best after enabling Google billing).
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {chat.messages.length === 0 && !chat.isLoading ? (
            <div className="flex h-full flex-col items-center justify-center px-4 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/30">
                <Sparkles className="h-8 w-8 text-white" />
              </div>
              <h2 className="text-xl font-semibold text-zinc-900 dark:text-white">
                What would you like to create?
              </h2>
              <p className="mt-2 max-w-md text-sm text-zinc-500 dark:text-white/50">
                Describe your vision, attach a reference photo for identity-preserving portraits,
                or pick a suggestion below.
              </p>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl py-4">
              {chat.messages.map((msg) => (
                <ChatMessageBubble
                  key={msg.id}
                  message={msg}
                  onRegenerate={handleRegenerate}
                />
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {chat.error && (
          <div className="mx-4 mb-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-600 dark:text-red-400">
            {chat.error}
          </div>
        )}

        <ChatInput
          onSend={handleSend}
          onAttach={handleAttach}
          attachedPreviews={chat.attachedFiles.map((f) => ({
            id: f.id,
            preview: f.preview,
            status: f.status,
            error: f.error,
            progress: f.progress,
          }))}
          onRemoveAttach={(id) =>
            chat.setAttachedFiles((prev) => prev.filter((f) => f.id !== id))
          }
          isSending={chat.isSending}
          settings={chat.settings}
          onSettingsChange={(s) => chat.setSettings((prev) => ({ ...prev, ...s }))}
        />
      </div>
    </div>
  )
}
