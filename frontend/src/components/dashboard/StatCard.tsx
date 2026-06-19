import type { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'

interface StatCardProps {
  label: string
  value: string | number
  change?: string
  icon: LucideIcon
  trend?: 'up' | 'down' | 'neutral'
}

export function StatCard({ label, value, change, icon: Icon, trend = 'neutral' }: StatCardProps) {
  return (
    <div className="glass rounded-2xl p-5 transition hover:border-violet-500/20">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-white/40">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold text-zinc-900 dark:text-white">{value}</p>
          {change && (
            <p
              className={cn(
                'mt-1 text-xs font-medium',
                trend === 'up' && 'text-emerald-600 dark:text-emerald-400',
                trend === 'down' && 'text-red-500 dark:text-red-400',
                trend === 'neutral' && 'text-zinc-500 dark:text-white/40',
              )}
            >
              {change}
            </p>
          )}
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15">
          <Icon className="h-5 w-5 text-violet-600 dark:text-violet-400" />
        </div>
      </div>
    </div>
  )
}
