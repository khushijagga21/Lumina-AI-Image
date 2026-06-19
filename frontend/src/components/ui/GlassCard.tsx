import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/utils'

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  hover?: boolean
  glow?: boolean
}

export function GlassCard({ children, className, hover, glow, ...props }: GlassCardProps) {
  return (
    <div
      className={cn(
        'glass rounded-2xl',
        hover && 'transition-all duration-300 hover:border-white/20 hover:bg-white/[0.07]',
        glow && 'glow-ring',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
