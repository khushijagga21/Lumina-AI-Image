import { apiFetch, apiUpload } from './client'

export { apiFetch, apiUpload, streamGeneration, ApiError, setApiTokenGetter, setClerkProfileGetter } from './client'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface AuthMe {
  id: string
  clerk_id: string
  email: string
  display_name: string | null
  avatar_url: string | null
  plan: 'free' | 'pro' | 'enterprise'
  credits: number
}

export interface CreditsInfo {
  credits: number
  monthly_credits: number
  plan: 'free' | 'pro' | 'enterprise'
}

export interface UploadItem {
  id: string
  filename: string
  public_url: string | null
  mime_type: string
  size_bytes: number
  width: number | null
  height: number | null
  created_at: string
}

export interface GenerationSettings {
  identity_strength: number
  style: 'dslr' | 'portrait' | 'cinematic'
  aspect_ratio: '1:1' | '4:3' | '16:9' | '9:16'
}

export interface Generation {
  id: string
  prompt: string
  status: string
  progress: number
  error_message: string | null
  settings: Record<string, unknown>
  result_url: string | null
  created_at: string
  completed_at: string | null
}

export interface Conversation {
  id: string
  title: string
  is_archived: boolean
  created_at: string
  updated_at: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  generation_id: string | null
  upload_ids: string[]
  result_url: string | null
  generation_status: string | null
  generation_progress: number | null
  created_at: string
}

export interface GalleryItem {
  id: string
  prompt: string
  result_url: string | null
  status: string
  created_at: string
  completed_at: string | null
}

export interface PlanInfo {
  tier: string
  name: string
  monthly_credits: number
  price_cents: number
  features: string[]
}

export interface UsageInfo {
  credits_used: number
  credits_remaining: number
  monthly_limit: number
  period_start: string
  period_end: string
}

export interface PublicConfig {
  image_provider: 'gemini' | 'openai' | 'inference' | 'placeholder'
  supports_reference_images: boolean
  gemini_configured: boolean
  dev_fallback_enabled: boolean
}

export interface AuthSyncProfile {
  email?: string
  display_name?: string | null
  avatar_url?: string | null
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export const authApi = {
  sync: (profile?: AuthSyncProfile) =>
    apiFetch<AuthMe>('/auth/sync', {
      method: 'POST',
      body: JSON.stringify(profile ?? {}),
    }),
  me: () => apiFetch<AuthMe>('/auth/me'),
}

// ── Users ─────────────────────────────────────────────────────────────────────

export const usersApi = {
  credits: () => apiFetch<CreditsInfo>('/users/me/credits'),
}

// ── Uploads ───────────────────────────────────────────────────────────────────

export const uploadsApi = {
  upload: (file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return apiUpload<UploadItem>('/uploads', fd)
  },
}

// ── Conversations ─────────────────────────────────────────────────────────────

export const conversationsApi = {
  list: () => apiFetch<{ items: Conversation[]; total: number }>('/conversations'),
  create: (title?: string) =>
    apiFetch<Conversation>('/conversations', {
      method: 'POST',
      body: JSON.stringify({ title: title || 'New chat' }),
    }),
  get: (id: string) => apiFetch<Conversation>(`/conversations/${id}`),
  delete: (id: string) =>
    apiFetch(`/conversations/${id}`, { method: 'DELETE' }),
  messages: (id: string) =>
    apiFetch<{ items: ChatMessage[]; total: number }>(`/conversations/${id}/messages`),
  send: (
    id: string,
    content: string,
    referenceUploadIds: string[],
    settings: GenerationSettings,
    parentGenerationId?: string,
  ) =>
    apiFetch<{ message: ChatMessage; generation: Generation }>(
      `/conversations/${id}/messages`,
      {
        method: 'POST',
        body: JSON.stringify({
          content,
          reference_upload_ids: referenceUploadIds,
          settings,
          parent_generation_id: parentGenerationId || null,
        }),
      },
    ),
}

// ── Generation ────────────────────────────────────────────────────────────────

export const generationApi = {
  create: (
    prompt: string,
    referenceUploadIds: string[],
    settings: GenerationSettings,
  ) =>
    apiFetch<Generation>('/generation', {
      method: 'POST',
      body: JSON.stringify({
        prompt,
        reference_upload_ids: referenceUploadIds,
        settings,
      }),
    }),
  get: (id: string) => apiFetch<Generation>(`/generation/${id}`),
  cancel: (id: string) =>
    apiFetch(`/generation/${id}/cancel`, { method: 'POST' }),
  list: (limit = 12) =>
    apiFetch<{ items: Generation[]; total: number }>(`/generation?limit=${limit}`),
}

// ── Gallery ───────────────────────────────────────────────────────────────────

export const galleryApi = {
  list: (params: { page?: number; page_size?: number; search?: string; date_from?: string; date_to?: string }) => {
    const q = new URLSearchParams()
    if (params.page) q.set('page', String(params.page))
    if (params.page_size) q.set('page_size', String(params.page_size))
    if (params.search) q.set('search', params.search)
    if (params.date_from) q.set('date_from', params.date_from)
    if (params.date_to) q.set('date_to', params.date_to)
    return apiFetch<{ items: GalleryItem[]; total: number; page: number; has_more: boolean }>(
      `/gallery?${q}`,
    )
  },
  download: (id: string) =>
    apiFetch<{ download_url: string }>(`/gallery/${id}/download`),
  delete: (id: string) =>
    apiFetch(`/gallery/${id}`, { method: 'DELETE' }),
}

// ── Config ────────────────────────────────────────────────────────────────────

export const configApi = {
  public: () => apiFetch<PublicConfig>('/config/public'),
}

// ── Billing ───────────────────────────────────────────────────────────────────

export const billingApi = {
  plan: () => apiFetch<PlanInfo>('/billing/plan'),
  usage: () => apiFetch<UsageInfo>('/billing/usage'),
  checkout: (plan: 'pro' | 'enterprise') =>
    apiFetch<{ checkout_url: string }>('/billing/checkout', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    }),
  invoices: () =>
    apiFetch<{ items: Array<{ id: string; amount_cents: number; currency: string; status: string; invoice_date: string }>; total: number }>(
      '/billing/invoices',
    ),
}
