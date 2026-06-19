import { Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'

interface AuthLayoutProps {
  children: ReactNode
  title: string
  subtitle: string
}

export function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen">
      <div className="relative hidden w-1/2 overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute inset-0 mesh-bg" />
        <div className="relative">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/30">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-semibold text-zinc-900 dark:text-white">Lumina</span>
          </Link>
        </div>
        <div className="relative">
          <h1 className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Ultra-realistic
            <br />
            <span className="text-gradient">AI photography</span>
          </h1>
          <p className="mt-4 max-w-md text-zinc-600 dark:text-white/50">
            Create DSLR-quality photos that preserve your identity. Upload, prompt, generate — in seconds.
          </p>
        </div>
        <p className="relative text-xs text-zinc-400 dark:text-white/30">
          © {new Date().getFullYear()} Lumina AI
        </p>
      </div>

      <div className="flex w-full flex-col justify-center px-6 py-12 lg:w-1/2 lg:px-16">
        <div className="mb-8 lg:hidden">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-semibold text-zinc-900 dark:text-white">Lumina</span>
          </Link>
        </div>

        <div className="mx-auto w-full max-w-md">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">{title}</h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-white/40">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
