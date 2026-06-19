import { useCallback, useEffect, useState } from 'react'
import { useAuth, useUser } from '@clerk/clerk-react'
import { usersApi, authApi, type CreditsInfo } from '../lib/api'

export function useCredits(apiReady = true) {
  const { isSignedIn } = useAuth()
  const { user } = useUser()
  const [credits, setCredits] = useState<CreditsInfo | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!isSignedIn || !apiReady) return
    setLoading(true)
    setError(null)
    try {
      const data = await usersApi.credits()
      setCredits(data)
    } catch {
      try {
        await authApi.sync({
          email: user?.primaryEmailAddress?.emailAddress,
          display_name: user?.fullName || user?.username || null,
          avatar_url: user?.imageUrl || null,
        })
        const data = await usersApi.credits()
        setCredits(data)
      } catch {
        setCredits(null)
        setError('Could not load credits')
      }
    } finally {
      setLoading(false)
    }
  }, [isSignedIn, apiReady, user])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { credits, loading, error, refresh }
}
