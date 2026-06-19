import { useUser } from '@clerk/clerk-react'
import { Link } from 'react-router-dom'
import { Bell, Globe, Moon, Shield, Sun, User, ArrowRight } from 'lucide-react'
import { useTheme } from '../../contexts/ThemeContext'
import { FadeIn } from '../../components/ui/FadeIn'
import { Button } from '../../components/ui/Button'
import { cn } from '../../lib/utils'

function Toggle({ enabled, onChange }: { enabled: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={() => onChange(!enabled)}
      className={cn(
        'relative h-6 w-11 rounded-full transition-colors',
        enabled ? 'bg-violet-600' : 'bg-zinc-300 dark:bg-white/20',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
          enabled && 'translate-x-5',
        )}
      />
    </button>
  )
}

export function SettingsPage() {
  const { theme, setTheme, isDark } = useTheme()
  const { user } = useUser()

  const displayName = user?.fullName ?? user?.username ?? 'User'
  const email = user?.primaryEmailAddress?.emailAddress ?? ''

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <FadeIn>
        <section className="glass rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15">
                <User className="h-5 w-5 text-violet-600 dark:text-violet-400" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Profile</h2>
                <p className="text-xs text-zinc-500 dark:text-white/40">
                  Signed in as {displayName}
                </p>
              </div>
            </div>
            <Link
              to="/dashboard/profile"
              className="inline-flex items-center gap-1 text-xs font-medium text-violet-600 hover:text-violet-500 dark:text-violet-400"
            >
              Manage profile
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-white/60">
                Display Name
              </label>
              <input
                type="text"
                readOnly
                value={displayName}
                className="w-full rounded-xl border border-black/8 bg-black/[0.02] px-3.5 py-2.5 text-sm text-zinc-900 dark:border-white/10 dark:bg-white/[0.03] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-white/60">
                Email
              </label>
              <input
                type="email"
                readOnly
                value={email}
                className="w-full rounded-xl border border-black/8 bg-black/[0.02] px-3.5 py-2.5 text-sm text-zinc-900 dark:border-white/10 dark:bg-white/[0.03] dark:text-white"
              />
            </div>
            <Link to="/dashboard/profile">
              <Button size="sm">Edit in Profile</Button>
            </Link>
          </div>
        </section>
      </FadeIn>

      <FadeIn delay={0.08}>
        <section className="mt-5 glass rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15">
              <Moon className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Appearance</h2>
              <p className="text-xs text-zinc-500 dark:text-white/40">Customize how Lumina looks</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={cn(
                'flex flex-col items-center gap-2 rounded-xl border p-4 transition',
                theme === 'light'
                  ? 'border-violet-500/40 bg-violet-500/10'
                  : 'border-black/8 hover:border-black/15 dark:border-white/10 dark:hover:border-white/20',
              )}
            >
              <Sun className="h-6 w-6 text-amber-500" />
              <span className="text-sm font-medium text-zinc-800 dark:text-white">Light</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={cn(
                'flex flex-col items-center gap-2 rounded-xl border p-4 transition',
                theme === 'dark'
                  ? 'border-violet-500/40 bg-violet-500/10'
                  : 'border-black/8 hover:border-black/15 dark:border-white/10 dark:hover:border-white/20',
              )}
            >
              <Moon className="h-6 w-6 text-violet-400" />
              <span className="text-sm font-medium text-zinc-800 dark:text-white">Dark</span>
            </button>
          </div>
          <p className="mt-3 text-xs text-zinc-500 dark:text-white/40">
            Currently using <strong>{isDark ? 'dark' : 'light'}</strong> mode
          </p>
        </section>
      </FadeIn>

      <FadeIn delay={0.12}>
        <section className="mt-5 glass rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15">
              <Bell className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Notifications</h2>
              <p className="text-xs text-zinc-500 dark:text-white/40">Email and push preferences</p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {[
              { label: 'Generation complete', desc: 'Notify when your photo is ready', default: true },
              { label: 'Credit alerts', desc: 'Warn when credits are low', default: true },
              { label: 'Product updates', desc: 'New features and improvements', default: false },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-zinc-800 dark:text-white/90">{item.label}</p>
                  <p className="text-xs text-zinc-500 dark:text-white/40">{item.desc}</p>
                </div>
                <Toggle enabled={item.default} onChange={() => {}} />
              </div>
            ))}
          </div>
        </section>
      </FadeIn>

      <FadeIn delay={0.16}>
        <section className="mt-5 glass rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15">
              <Shield className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Privacy & Security</h2>
              <p className="text-xs text-zinc-500 dark:text-white/40">Data and account security</p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <button
              type="button"
              onClick={() => window.location.assign('/forgot-password')}
              className="flex w-full items-center justify-between rounded-xl border border-black/8 px-4 py-3 text-left transition hover:bg-black/[0.02] dark:border-white/10 dark:hover:bg-white/[0.03]"
            >
              <span className="text-sm text-zinc-800 dark:text-white/90">Change password</span>
              <Globe className="h-4 w-4 text-zinc-400" />
            </button>
            <button
              type="button"
              className="flex w-full items-center justify-between rounded-xl border border-black/8 px-4 py-3 text-left transition hover:bg-black/[0.02] dark:border-white/10 dark:hover:bg-white/[0.03]"
            >
              <span className="text-sm text-zinc-800 dark:text-white/90">Download my data</span>
              <Globe className="h-4 w-4 text-zinc-400" />
            </button>
            <button
              type="button"
              className="flex w-full items-center justify-between rounded-xl border border-red-500/20 px-4 py-3 text-left text-red-600 transition hover:bg-red-500/5 dark:text-red-400"
            >
              <span className="text-sm font-medium">Delete account</span>
            </button>
          </div>
        </section>
      </FadeIn>
    </div>
  )
}
