import { Menu, Moon, Sun } from 'lucide-react'
import { useTheme } from '../../contexts/ThemeContext'
import { AuthButtons } from '../auth/AuthButtons'
import { cn } from '../../lib/utils'

interface HeaderProps {
  sidebarCollapsed: boolean
  onMenuClick: () => void
}

export function Header({ sidebarCollapsed, onMenuClick }: HeaderProps) {
  const { isDark, toggleTheme } = useTheme()

  return (
    <header
      className={cn(
        'fixed top-0 right-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-surface-950/70 px-4 backdrop-blur-xl transition-all duration-300 sm:px-6',
        sidebarCollapsed ? 'left-[72px]' : 'left-64',
        'max-lg:left-0',
      )}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-white/60 transition hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <nav className="hidden items-center gap-1 md:flex">
          {['Explore', 'Community', 'Docs', 'API'].map((item) => (
            <a
              key={item}
              href={`#${item.toLowerCase()}`}
              className="rounded-lg px-3 py-2 text-sm text-white/60 transition hover:bg-white/5 hover:text-white"
            >
              {item}
            </a>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={toggleTheme}
          className="rounded-lg p-2 text-zinc-500 transition hover:bg-black/5 hover:text-zinc-900 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
          aria-label="Toggle theme"
        >
          {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
        <AuthButtons />
      </div>
    </header>
  )
}
