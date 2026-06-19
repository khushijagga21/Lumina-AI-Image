import { motion } from 'framer-motion'
import { ArrowRight, Play, Sparkles, Zap } from 'lucide-react'
import { Button } from '../ui/Button'
import { FadeIn } from '../ui/FadeIn'

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-8 pb-12 sm:pt-12 sm:pb-16">
      <div className="pointer-events-none absolute inset-0 mesh-bg" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="flex justify-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-1.5 text-sm text-violet-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Powered by FLUX.1 Kontext + InstantID</span>
            </div>
          </div>
        </FadeIn>

        <FadeIn delay={0.1}>
          <h1 className="mx-auto mt-8 max-w-4xl text-center text-4xl font-bold tracking-tight sm:text-5xl lg:text-7xl">
            <span className="text-gradient">Ultra-realistic photos</span>
            <br />
            <span className="text-white">that look exactly like you</span>
          </h1>
        </FadeIn>

        <FadeIn delay={0.2}>
          <p className="mx-auto mt-6 max-w-2xl text-center text-lg leading-relaxed text-white/60 sm:text-xl">
            Upload your photos, describe your vision, and get DSLR-quality images
            with perfect facial identity preservation. No AI-art look — just real photography.
          </p>
        </FadeIn>

        <FadeIn delay={0.3}>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button size="lg" className="group min-w-[200px]">
              Start Creating Free
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
            <Button variant="secondary" size="lg" className="min-w-[200px]">
              <Play className="h-4 w-4" />
              Watch Demo
            </Button>
          </div>
        </FadeIn>

        <FadeIn delay={0.4}>
          <div className="mt-12 flex flex-wrap items-center justify-center gap-8 text-sm text-white/40">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-violet-400" />
              <span>~30s generation</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-violet-400">●</span>
              <span>4K export</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-violet-400">●</span>
              <span>99.2% identity match</span>
            </div>
          </div>
        </FadeIn>

        <FadeIn delay={0.5}>
          <div className="relative mx-auto mt-16 max-w-5xl">
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -left-4 top-8 hidden h-48 w-36 overflow-hidden rounded-2xl border border-white/20 shadow-2xl sm:block lg:-left-12 lg:h-56 lg:w-44"
            >
              <div className="h-full w-full bg-gradient-to-br from-violet-600/40 to-purple-800/40 backdrop-blur-sm" />
              <div className="absolute inset-0 flex items-end p-3">
                <span className="rounded-md bg-black/50 px-2 py-1 text-xs text-white/80">Before</span>
              </div>
            </motion.div>

            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
              className="absolute -right-4 top-16 hidden h-48 w-36 overflow-hidden rounded-2xl border border-white/20 shadow-2xl sm:block lg:-right-12 lg:h-56 lg:w-44"
            >
              <div className="h-full w-full bg-gradient-to-br from-emerald-600/30 to-teal-800/40 backdrop-blur-sm" />
              <div className="absolute inset-0 flex items-end p-3">
                <span className="rounded-md bg-black/50 px-2 py-1 text-xs text-white/80">After</span>
              </div>
            </motion.div>

            <div className="glass-strong glow-ring overflow-hidden rounded-3xl p-1">
              <div className="aspect-[16/10] overflow-hidden rounded-[22px] bg-gradient-to-br from-surface-800 via-violet-950/50 to-surface-900">
                <div className="flex h-full items-center justify-center">
                  <div className="text-center">
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-violet-500/20">
                      <Sparkles className="h-10 w-10 text-violet-400" />
                    </div>
                    <p className="mt-4 text-lg font-medium text-white/80">Your masterpiece awaits</p>
                    <p className="mt-1 text-sm text-white/40">Upload photos and start generating</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  )
}
