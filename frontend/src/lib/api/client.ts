const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1'

export class ApiError extends Error {
  status: number
  detail?: string

  constructor(message: string, status: number, detail?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
  }
}

type GetToken = () => Promise<string | null>

export type ClerkProfile = {
  id: string
  email?: string | null
  name?: string | null
  avatarUrl?: string | null
}

type GetClerkProfile = () => ClerkProfile | null

let tokenGetter: GetToken | null = null
let clerkProfileGetter: GetClerkProfile | null = null

export function setApiTokenGetter(getter: GetToken) {
  tokenGetter = getter
}

export function setClerkProfileGetter(getter: GetClerkProfile) {
  clerkProfileGetter = getter
}

async function applyAuthHeaders(headers: Headers) {
  if (tokenGetter) {
    const token = await tokenGetter()
    if (token) headers.set('Authorization', `Bearer ${token}`)
  }

  if (clerkProfileGetter) {
    const profile = clerkProfileGetter()
    if (profile?.id) {
      headers.set('X-Clerk-User-Id', profile.id)
      if (profile.email) headers.set('X-Clerk-Email', profile.email)
      if (profile.name) headers.set('X-Clerk-Name', profile.name)
      if (profile.avatarUrl) headers.set('X-Clerk-Avatar', profile.avatarUrl)
    }
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers)
  await applyAuthHeaders(headers)

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })

  if (!res.ok) {
    let detail = res.statusText
    try {
      const err = await res.json()
      detail = err.detail || err.message || detail
    } catch {
      /* ignore */
    }
    throw new ApiError(detail, res.status, detail)
  }

  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export function apiUpload<T>(path: string, formData: FormData): Promise<T> {
  return apiFetch<T>(path, { method: 'POST', body: formData })
}

export async function* streamGeneration(
  generationId: string,
): AsyncGenerator<Record<string, unknown>> {
  const headers = new Headers()
  await applyAuthHeaders(headers)

  const res = await fetch(`${API_BASE}/generation/${generationId}/stream`, { headers })
  if (!res.ok || !res.body) throw new ApiError('Stream failed', res.status)

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          yield JSON.parse(line.slice(6))
        } catch {
          /* ignore */
        }
      }
    }
  }
}
