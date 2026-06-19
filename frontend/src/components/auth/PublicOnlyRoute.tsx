import { useAuth } from '@clerk/clerk-react'
import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { AuthLoading } from './AuthLoading'

interface PublicOnlyRouteProps {
  children: ReactNode
}

export function PublicOnlyRoute({ children }: PublicOnlyRouteProps) {
  const { isLoaded, isSignedIn } = useAuth()

  if (!isLoaded) return <AuthLoading />
  if (isSignedIn) return <Navigate to="/dashboard" replace />

  return children
}
