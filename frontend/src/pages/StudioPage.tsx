import { SignedIn, SignedOut, RedirectToSignIn } from '@clerk/clerk-react'
import { Navigate } from 'react-router-dom'

export function StudioPage() {
  return (
    <>
      <SignedOut>
        <RedirectToSignIn redirectUrl="/dashboard/chat" />
      </SignedOut>
      <SignedIn>
        <Navigate to="/dashboard/chat" replace />
      </SignedIn>
    </>
  )
}
