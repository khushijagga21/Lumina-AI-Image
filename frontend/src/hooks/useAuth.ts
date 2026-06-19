import { useAuth as useClerkAuth, useUser } from '@clerk/clerk-react'

export function useAuth() {
  const auth = useClerkAuth()
  const { user, isLoaded: userLoaded } = useUser()

  return {
    ...auth,
    user,
    userLoaded,
    isReady: auth.isLoaded && userLoaded,
    displayName: user?.fullName ?? user?.username ?? 'User',
    email: user?.primaryEmailAddress?.emailAddress ?? '',
    avatarUrl: user?.imageUrl,
  }
}
