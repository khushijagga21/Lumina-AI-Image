import { Outlet } from 'react-router-dom'
import { useState } from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { DashboardSidebar } from './DashboardSidebar'
import { DashboardHeader } from './DashboardHeader'
import { cn } from '../../lib/utils'
import { useApiAuth } from '../../hooks/useApiAuth'

export function DashboardLayout() {
  const { ready, error, retry } = useApiAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  return (
    <div className="min-h-screen">
      <DashboardSidebar
        open={sidebarOpen}
        collapsed={sidebarCollapsed}
        onClose={() => setSidebarOpen(false)}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
      />

      <DashboardHeader
        sidebarCollapsed={sidebarCollapsed}
        onMenuClick={() => setSidebarOpen(true)}
      />

      {error && (
        <div
          className={cn(
            'fixed top-16 right-0 z-40 flex items-center gap-3 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-800 dark:text-amber-200',
            sidebarCollapsed ? 'left-0 lg:left-[72px]' : 'left-0 lg:left-64',
          )}
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={retry}
            className="flex items-center gap-1 rounded-lg bg-amber-500/20 px-2 py-1 text-xs font-medium hover:bg-amber-500/30"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        </div>
      )}

      <main
        className={cn(
          'min-h-screen pt-16 transition-[padding] duration-300',
          error ? 'pt-24' : 'pt-16',
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-64',
        )}
      >
        <Outlet />
      </main>
    </div>
  )
}
