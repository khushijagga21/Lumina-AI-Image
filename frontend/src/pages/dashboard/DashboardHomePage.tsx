import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Camera, Clock, Image, Sparkles, Zap } from 'lucide-react'
import { StatCard } from '../../components/dashboard/StatCard'
import { Button } from '../../components/ui/Button'
import { FadeIn } from '../../components/ui/FadeIn'
import { useCredits } from '../../hooks/useCredits'
import { generationApi, galleryApi, type Generation } from '../../lib/api'

export function DashboardHomePage() {
  const { credits } = useCredits()
  const [recent, setRecent] = useState<Generation[]>([])
  const [galleryTotal, setGalleryTotal] = useState(0)

  useEffect(() => {
    generationApi.list(5).then((d) => setRecent(d.items)).catch(() => {})
    galleryApi.list({ page: 1, page_size: 1 }).then((d) => setGalleryTotal(d.total)).catch(() => {})
  }, [])

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <FadeIn>
        <div className="glass-strong glow-ring relative overflow-hidden rounded-2xl p-6 sm:p-8">
          <div className="pointer-events-none absolute inset-0 mesh-bg opacity-60" />
          <div className="relative">
            <p className="text-sm font-medium text-violet-600 dark:text-violet-300">Welcome back</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
              What will you{' '}
              <span className="text-gradient">create today?</span>
            </h2>
            <p className="mt-2 max-w-lg text-sm text-zinc-600 dark:text-white/50">
              Chat with Lumina AI to generate stunning images — just like ChatGPT or Gemini.
            </p>
            <Link to="/dashboard/chat" className="mt-5 inline-block">
              <Button className="group">
                <Sparkles className="mr-2 h-4 w-4" />
                Start creating
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
          </div>
        </div>
      </FadeIn>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Credits Left" value={credits?.credits ?? '—'} change={`${credits?.plan ?? 'free'} plan`} icon={Zap} />
        <StatCard label="Generations" value={recent.length > 0 ? '—' : 0} change="Recent activity" icon={Camera} />
        <StatCard label="Gallery Items" value={galleryTotal} change="Completed images" icon={Image} />
      </div>

      <div className="mt-6">
        <FadeIn>
          <div className="glass rounded-2xl p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">Recent Generations</h3>
              <Link
                to="/dashboard/gallery"
                className="text-xs font-medium text-violet-600 hover:text-violet-500 dark:text-violet-400"
              >
                View all
              </Link>
            </div>
            {recent.length === 0 ? (
              <p className="py-8 text-center text-sm text-zinc-500 dark:text-white/40">
                No generations yet.{' '}
                <Link to="/dashboard/chat" className="text-violet-600 dark:text-violet-400">
                  Create your first image
                </Link>
              </p>
            ) : (
              <div className="space-y-3">
                {recent.map((item, i) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className="flex items-center gap-4 rounded-xl border border-black/6 bg-black/[0.02] p-3 dark:border-white/8 dark:bg-white/[0.02]"
                  >
                    {item.result_url ? (
                      <img src={item.result_url} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <div className="h-14 w-14 shrink-0 rounded-lg bg-violet-900/50" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-zinc-800 dark:text-white/90">
                        {item.prompt}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500 dark:text-white/40">
                        <Clock className="h-3 w-3" />
                        {new Date(item.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] font-medium capitalize text-violet-600 dark:text-violet-300">
                      {item.status.replace(/_/g, ' ')}
                    </span>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </FadeIn>
      </div>
    </div>
  )
}
