import { useCallback, useEffect, useRef, useState } from 'react'
import {
  conversationsApi,
  uploadsApi,
  streamGeneration,
  type ChatMessage,
  type Conversation,
  type GenerationSettings,
} from '../lib/api'
import { ApiError } from '../lib/api/client'
import type { UploadFileItem } from '../types/upload'

const DEFAULT_SETTINGS: GenerationSettings = {
  identity_strength: 85,
  style: 'dslr',
  aspect_ratio: '4:3',
}

export function useChat(apiReady = true) {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [attachedFiles, setAttachedFiles] = useState<UploadFileItem[]>([])
  const [settings, setSettings] = useState<GenerationSettings>(DEFAULT_SETTINGS)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const loadConversations = useCallback(async () => {
    if (!apiReady) return
    try {
      const data = await conversationsApi.list()
      setConversations(data.items)
      if (!activeId && data.items.length > 0) {
        setActiveId(data.items[0].id)
      }
    } catch {
      /* ignore */
    }
  }, [activeId, apiReady])

  const loadMessages = useCallback(async (conversationId: string) => {
    setIsLoading(true)
    try {
      const data = await conversationsApi.messages(conversationId)
      setMessages(data.items)
    } catch {
      setMessages([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  useEffect(() => {
    if (activeId) loadMessages(activeId)
    else setMessages([])
  }, [activeId, loadMessages])

  const newChat = useCallback(async () => {
    const conv = await conversationsApi.create()
    setConversations((prev) => [conv, ...prev])
    setActiveId(conv.id)
    setMessages([])
    setAttachedFiles([])
    setError(null)
    return conv
  }, [])

  const deleteChat = useCallback(async (id: string) => {
    await conversationsApi.delete(id)
    setConversations((prev) => prev.filter((c) => c.id !== id))
    if (activeId === id) {
      setActiveId(null)
      setMessages([])
    }
  }, [activeId])

  const uploadFile = useCallback(async (file: File, onProgress: (n: number) => void) => {
    onProgress(20)
    const result = await uploadsApi.upload(file)
    onProgress(100)
    return result.id
  }, [])

  const pollGeneration = useCallback((generationId: string, messageId: string) => {
    if (pollRef.current) clearInterval(pollRef.current)

    const run = async () => {
      try {
        for await (const event of streamGeneration(generationId)) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === messageId
                ? {
                    ...m,
                    generation_status: event.status as string,
                    generation_progress: event.progress as number,
                    result_url: (event.result_url as string) || m.result_url,
                    content:
                      event.status === 'completed'
                        ? "Here's your generated image."
                        : event.status === 'failed'
                          ? (event.error_message as string) ||
                            'Generation failed. Check backend logs or API quota.'
                          : (event.stage_label as string) || m.content,
                  }
                : m,
            ),
          )
          if (['completed', 'failed', 'cancelled'].includes(event.status as string)) {
            if (pollRef.current) clearInterval(pollRef.current)
            setIsSending(false)
            break
          }
        }
      } catch {
        setIsSending(false)
      }
    }
    run()
  }, [])

  const sendMessage = useCallback(
    async (content: string, parentGenerationId?: string) => {
      if (!content.trim() || isSending || !apiReady) return

      const uploading = attachedFiles.some(
        (f) => f.status === 'uploading' || f.status === 'validating',
      )
      if (uploading) {
        setError('Please wait for your photo to finish uploading')
        return
      }

      const failed = attachedFiles.some((f) => f.status === 'error')
      if (failed) {
        setError('Remove failed uploads before generating')
        return
      }

      setError(null)
      setIsSending(true)

      let convId = activeId
      if (!convId) {
        const conv = await newChat()
        convId = conv.id
      }

      const uploadIds = attachedFiles
        .filter((f) => f.serverId)
        .map((f) => f.serverId!)

      try {
        const { message, generation } = await conversationsApi.send(
          convId,
          content.trim(),
          uploadIds,
          settings,
          parentGenerationId,
        )

        const userMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: 'user',
          content: content.trim(),
          generation_id: null,
          upload_ids: uploadIds,
          result_url: null,
          generation_status: null,
          generation_progress: null,
          created_at: new Date().toISOString(),
        }

        setMessages((prev) => [...prev, userMsg, message])
        setAttachedFiles([])
        loadConversations()
        pollGeneration(generation.id, message.id)
      } catch (err) {
        setIsSending(false)
        if (err instanceof ApiError) {
          setError(err.detail || err.message)
        } else {
          setError('Failed to send message')
        }
      }
    },
    [activeId, apiReady, attachedFiles, isSending, loadConversations, newChat, pollGeneration, settings],
  )

  return {
    conversations,
    activeId,
    setActiveId,
    messages,
    isLoading,
    isSending,
    error,
    attachedFiles,
    setAttachedFiles,
    settings,
    setSettings,
    newChat,
    deleteChat,
    sendMessage,
    uploadFile,
    loadConversations,
  }
}
