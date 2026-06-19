import { ClerkProvider } from '@clerk/clerk-react'
import type { ReactNode } from 'react'
import { clerkAppearance, clerkPublishableKey, isClerkConfigured } from '../lib/clerk'

interface AuthProviderProps {
  children: ReactNode
}

function ClerkSetupRequired() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-6 dark:bg-surface-950">
      <div className="max-w-md rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-center">
        <h1 className="text-lg font-semibold text-zinc-900 dark:text-white">Clerk not configured</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-white/60">
          Copy <code className="rounded bg-black/10 px-1.5 py-0.5 text-xs">.env.example</code> to{' '}
          <code className="rounded bg-black/10 px-1.5 py-0.5 text-xs">.env</code> and set your{' '}
          <code className="rounded bg-black/10 px-1.5 py-0.5 text-xs">VITE_CLERK_PUBLISHABLE_KEY</code>.
        </p>
        <a
          href="https://dashboard.clerk.com"
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-block text-sm font-medium text-violet-600 hover:text-violet-500 dark:text-violet-400"
        >
          Get keys from Clerk Dashboard →
        </a>
      </div>
    </div>
  )
}

export function AuthProvider({ children }: AuthProviderProps) {
  if (!isClerkConfigured()) {
    return <ClerkSetupRequired />
  }

  return (
    <ClerkProvider
      publishableKey={clerkPublishableKey}
      appearance={clerkAppearance}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
    >
      {children}
    </ClerkProvider>
  )
}
