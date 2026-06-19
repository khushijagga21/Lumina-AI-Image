import { NavLink } from 'react-router-dom'
import {
  Camera,
  ChevronLeft,
  CreditCard,
  Home,
  Image,
  Settings,
  Sparkles,
  User,
  X,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { useCredits } from '../../hooks/useCredits'

const navItems = [
  { to: '/dashboard', icon: Home, label: 'Home', end: true },
  { to: '/dashboard/chat', icon: Camera, label: 'Create', end: false },
  { to: '/dashboard/gallery', icon: Image, label: 'Gallery', end: false },
  { to: '/dashboard/billing', icon: CreditCard, label: 'Billing', end: false },
  { to: '/dashboard/profile', icon: User, label: 'Profile', end: false },
  { to: '/dashboard/settings', icon: Settings, label: 'Settings', end: false },
]

interface DashboardSidebarProps {
  open: boolean
  collapsed: boolean
  onClose: () => void
  onToggleCollapse: () => void
}

export function DashboardSidebar({
  open,
  collapsed,
  onClose,
  onToggleCollapse,
}: DashboardSidebarProps) {
  const { credits } = useCredits()

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          'fixed left-0 top-0 z-50 flex h-full flex-col border-r transition-all duration-300',
          'border-black/8 bg-white/80 backdrop-blur-2xl dark:border-white/10 dark:bg-surface-900/90',
          collapsed ? 'w-[72px]' : 'w-64',
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-black/8 px-4 dark:border-white/10">
          {!collapsed ? (
            <NavLink to="/dashboard" className="flex items-center gap-2.5" onClick={onClose}>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/30">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <span className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-white">
                Lumina
              </span>
            </NavLink>
          ) : (
            <NavLink to="/dashboard" className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600">
              <Sparkles className="h-4 w-4 text-white" />
            </NavLink>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-black/5 hover:text-zinc-900 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {!collapsed && (
            <p className="mb-2 px-3 text-xs font-medium uppercase tracking-wider text-zinc-400 dark:text-white/40">
              Dashboard
            </p>
          )}
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-violet-500/15 text-violet-600 dark:text-violet-300'
                    : 'text-zinc-600 hover:bg-black/5 hover:text-zinc-900 dark:text-white/60 dark:hover:bg-white/5 dark:hover:text-white',
                  collapsed && 'justify-center px-2',
                )
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        {!collapsed && (
          <div className="border-t border-black/8 p-4 dark:border-white/10">
            <div className="glass rounded-xl p-4">
              <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
                {credits?.plan === 'pro' ? 'Pro Plan' : credits?.plan === 'enterprise' ? 'Enterprise' : 'Free Plan'}
              </p>
              <p className="mt-1 text-sm text-zinc-500 dark:text-white/60">
                {credits?.credits ?? '—'} credits left
              </p>
              <NavLink
                to="/dashboard/billing"
                onClick={onClose}
                className="mt-3 block w-full rounded-lg bg-violet-600/15 py-2 text-center text-xs font-medium text-violet-600 transition hover:bg-violet-600/25 dark:text-violet-300"
              >
                Upgrade
              </NavLink>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden border-t border-black/8 p-3 text-zinc-400 transition hover:text-zinc-700 dark:border-white/10 dark:text-white/40 dark:hover:text-white lg:block"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronLeft className={cn('mx-auto h-5 w-5 transition-transform', collapsed && 'rotate-180')} />
        </button>
      </aside>
    </>
  )
}
