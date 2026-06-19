export const clerkAppearance = {
  variables: {
    colorPrimary: '#8b5cf6',
    colorDanger: '#ef4444',
    colorSuccess: '#10b981',
    colorWarning: '#f59e0b',
    colorText: '#18181b',
    colorTextSecondary: '#71717a',
    colorBackground: '#ffffff',
    colorInputBackground: '#fafafa',
    colorInputText: '#18181b',
    borderRadius: '0.75rem',
    fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif',
  },
  elements: {
    rootBox: 'w-full',
    card: 'shadow-none border border-black/8 bg-white/90 backdrop-blur-xl dark:border-white/10 dark:bg-surface-900/95',
    headerTitle: 'text-zinc-900 dark:text-white font-semibold',
    headerSubtitle: 'text-zinc-500 dark:text-white/50',
    socialButtonsBlockButton:
      'border border-black/8 bg-black/[0.02] hover:bg-black/[0.04] dark:border-white/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.06]',
    formButtonPrimary:
      'bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 shadow-lg shadow-violet-500/20',
    formFieldInput:
      'border border-black/8 bg-black/[0.02] focus:ring-2 focus:ring-violet-500/30 dark:border-white/10 dark:bg-white/[0.03]',
    footerActionLink: 'text-violet-600 hover:text-violet-500 dark:text-violet-400',
    identityPreviewEditButton: 'text-violet-600 dark:text-violet-400',
    navbarButton: 'text-zinc-600 dark:text-white/70',
    profileSectionPrimaryButton: 'text-violet-600 dark:text-violet-400',
    badge: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
    alertText: 'text-zinc-700 dark:text-white/80',
  },
}

export const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

export function isClerkConfigured(): boolean {
  return Boolean(
    clerkPublishableKey &&
      clerkPublishableKey !== 'pk_test_your_publishable_key_here' &&
      clerkPublishableKey.startsWith('pk_'),
  )
}
