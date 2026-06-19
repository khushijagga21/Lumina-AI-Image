import { useAuth, useUser } from '@clerk/clerk-react'
import { useCallback, useEffect, useState } from 'react'
import { setApiTokenGetter, setClerkProfileGetter, ApiError } from '../lib/api/client'
import { authApi } from '../lib/api'

function apiConnectionHelp(): string {
  return 'Could not reach the API. Run .\\start-backend.ps1, restart the frontend, then click Retry.'
}

export function useApiAuth() {
  const { getToken, isSignedIn, isLoaded } = useAuth()
  const { user, isLoaded: userLoaded } = useUser()
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setApiTokenGetter(async () => {
      try {
        return await getToken({ skipCache: true })
      } catch {
        return null
      }
    })
  }, [getToken])

  useEffect(() => {
    setClerkProfileGetter(() => {
      if (!user) return null
      return {
        id: user.id,
        email: user.primaryEmailAddress?.emailAddress ?? null,
        name: user.fullName || user.username || null,
        avatarUrl: user.imageUrl ?? null,
      }
    })
  }, [user])

  const sync = useCallback(async () => {
    if (!isSignedIn || !user) {
      setReady(false)
      setError(null)
      return
    }

    try {
      await authApi.sync({
        email: user.primaryEmailAddress?.emailAddress,
        display_name: user.fullName || user.username || null,
        avatar_url: user.imageUrl || null,
      })
      setReady(true)
      setError(null)
    } catch (err) {
      setReady(false)
      if (err instanceof ApiError) {
        const detail = typeof err.detail === 'string' ? err.detail : apiConnectionHelp()
        setError(detail)
      } else if (err instanceof TypeError) {
        setError(apiConnectionHelp())
      } else {
        setError(apiConnectionHelp())
      }
    }
  }, [isSignedIn, user])

  useEffect(() => {
    if (!isLoaded || !userLoaded) return
    if (!isSignedIn) {
      setReady(false)
      setError(null)
      return
    }
    sync()
  }, [isLoaded, userLoaded, isSignedIn, sync])

  return { ready, error, retry: sync }
}
