import { UserProfile } from '@clerk/clerk-react'
import { FadeIn } from '../../components/ui/FadeIn'

export function ProfilePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <FadeIn>
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Your Profile</h2>
          <p className="text-sm text-zinc-500 dark:text-white/40">
            Manage your account, security, and connected accounts
          </p>
        </div>
      </FadeIn>

      <FadeIn delay={0.05}>
        <div className="overflow-hidden rounded-2xl border border-black/8 dark:border-white/10">
          <UserProfile
            routing="hash"
            appearance={{
              elements: {
                rootBox: 'w-full',
                card: 'shadow-none border-0 bg-transparent w-full max-w-none',
                navbar: 'border-b border-black/8 dark:border-white/10',
                pageScrollBox: 'p-4 sm:p-6',
              },
            }}
          />
        </div>
      </FadeIn>
    </div>
  )
}
