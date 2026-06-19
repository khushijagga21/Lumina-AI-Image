import { NavLink } from 'react-router-dom'
import {
  Camera,
  ChevronLeft,
  CreditCard,
  Home,
  Image,
  LayoutDashboard,
  Settings,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { cn } from '../../lib/utils'

const navItems = [
  { to: '/', icon: Home, label: 'Home', end: true },
  { to: '/studio', icon: Camera, label: 'Studio', end: false },
  { to: '/#features', icon: Sparkles, label: 'Features', end: false },
  { to: '/#pricing', icon: CreditCard, label: 'Pricing', end: false },
  { to: '/#testimonials', icon: Star, label: 'Reviews', end: false },
]

const toolItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/dashboard/gallery', icon: Image, label: 'Gallery' },
  { to: '/dashboard/settings', icon: Settings, label: 'Settings' },
]

interface SidebarProps {
  open: boolean
  collapsed: boolean
  onClose: () => void
  onToggleCollapse: () => void
}

export function Sidebar({ open, collapsed, onClose, onToggleCollapse }: SidebarProps) {
  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          'fixed left-0 top-0 z-50 flex h-full flex-col border-r border-white/10 bg-surface-900/80 backdrop-blur-2xl transition-all duration-300',
          collapsed ? 'w-[72px]' : 'w-64',
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          {!collapsed && (
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/30">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <span className="text-lg font-semibold tracking-tight text-white">Lumina</span>
            </div>
          )}
          {collapsed && (
            <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          <p className={cn('mb-2 px-3 text-xs font-medium uppercase tracking-wider text-white/40', collapsed && 'sr-only')}>
            Navigation
          </p>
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
                    ? 'bg-violet-500/15 text-violet-300'
                    : 'text-white/60 hover:bg-white/5 hover:text-white',
                  collapsed && 'justify-center px-2',
                )
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}

          <div className="my-4 border-t border-white/10" />

          <p className={cn('mb-2 px-3 text-xs font-medium uppercase tracking-wider text-white/40', collapsed && 'sr-only')}>
            Tools
          </p>
          {toolItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={label}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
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
          <div className="border-t border-white/10 p-4">
            <div className="glass rounded-xl p-4">
              <p className="text-xs font-medium text-violet-300">Free Plan</p>
              <p className="mt-1 text-sm text-white/60">5 credits remaining</p>
              <button
                type="button"
                className="mt-3 w-full rounded-lg bg-violet-600/20 py-2 text-xs font-medium text-violet-300 transition hover:bg-violet-600/30"
              >
                Upgrade to Pro
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden border-t border-white/10 p-3 text-white/40 transition hover:text-white lg:block"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronLeft className={cn('mx-auto h-5 w-5 transition-transform', collapsed && 'rotate-180')} />
        </button>
      </aside>
    </>
  )
}
