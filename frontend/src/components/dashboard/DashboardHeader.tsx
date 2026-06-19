import { useUser, UserButton } from '@clerk/clerk-react'
import { Bell, Menu, Moon, Search, Sun } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useTheme } from '../../contexts/ThemeContext'
import { cn } from '../../lib/utils'

const TITLES: Record<string, string> = {
  '/dashboard': 'Home',
  '/dashboard/studio': 'Studio',
  '/dashboard/gallery': 'Gallery',
  '/dashboard/billing': 'Billing',
  '/dashboard/settings': 'Settings',
  '/dashboard/profile': 'Profile',
}

interface DashboardHeaderProps {
  sidebarCollapsed: boolean
  onMenuClick: () => void
}

export function DashboardHeader({ sidebarCollapsed, onMenuClick }: DashboardHeaderProps) {
  const { pathname } = useLocation()
  const { isDark, toggleTheme } = useTheme()
  const { user } = useUser()
  const title = TITLES[pathname] ?? 'Dashboard'

  const firstName = user?.firstName ?? user?.username ?? 'there'

  return (
    <header
      className={cn(
        'fixed top-0 right-0 z-30 flex h-16 items-center justify-between border-b px-4 backdrop-blur-xl transition-all duration-300 sm:px-6',
        'border-black/8 bg-white/70 dark:border-white/10 dark:bg-surface-950/80',
        sidebarCollapsed ? 'left-[72px]' : 'left-64',
        'max-lg:left-0',
      )}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-zinc-500 transition hover:bg-black/5 hover:text-zinc-900 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-base font-semibold text-zinc-900 dark:text-white sm:text-lg">{title}</h1>
          <p className="hidden text-xs text-zinc-500 dark:text-white/40 sm:block">
            Welcome back, {firstName}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1 sm:gap-2">
        <div className="hidden items-center gap-2 rounded-xl border border-black/8 bg-black/[0.02] px-3 py-2 dark:border-white/10 dark:bg-white/[0.03] md:flex">
          <Search className="h-4 w-4 text-zinc-400 dark:text-white/40" />
          <input
            type="search"
            placeholder="Search…"
            className="w-40 bg-transparent text-sm text-zinc-700 placeholder:text-zinc-400 focus:outline-none dark:text-white dark:placeholder:text-white/30"
          />
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="rounded-lg p-2 text-zinc-500 transition hover:bg-black/5 hover:text-zinc-900 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
          aria-label="Toggle theme"
        >
          {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>

        <button
          type="button"
          className="rounded-lg p-2 text-zinc-500 transition hover:bg-black/5 hover:text-zinc-900 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
        </button>

        <UserButton
          afterSignOutUrl="/"
          appearance={{
            elements: {
              avatarBox: 'h-9 w-9 ring-2 ring-violet-500/20',
              userButtonPopoverCard: 'border border-black/8 dark:border-white/10',
            },
          }}
        />
      </div>
    </header>
  )
}
