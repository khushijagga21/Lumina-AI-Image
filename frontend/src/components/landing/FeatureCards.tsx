import {
  Aperture,
  Camera,
  Download,
  Layers,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react'
import { FadeIn } from '../ui/FadeIn'
import { GlassCard } from '../ui/GlassCard'

const features = [
  {
    icon: Shield,
    title: 'Identity Preservation',
    description:
      'InstantID & PuLID technology locks in your facial features with 99.2% accuracy across every generation.',
    gradient: 'from-violet-500 to-purple-600',
  },
  {
    icon: Camera,
    title: 'DSLR Photography',
    description:
      'Natural skin texture, realistic eyes, authentic lighting, and real-world depth of field — never AI-art.',
    gradient: 'from-blue-500 to-cyan-600',
  },
  {
    icon: Zap,
    title: 'Lightning Fast',
    description:
      'Generate ultra-realistic photos in under 30 seconds with FLUX.1 Kontext powered inference.',
    gradient: 'from-amber-500 to-orange-600',
  },
  {
    icon: Layers,
    title: 'Multi-Photo Input',
    description:
      'Upload up to 10 reference photos for maximum identity accuracy from every angle and expression.',
    gradient: 'from-emerald-500 to-teal-600',
  },
  {
    icon: Aperture,
    title: 'Advanced Controls',
    description:
      'Fine-tune identity strength, photography style, aspect ratio, and resolution for perfect results.',
    gradient: 'from-pink-500 to-rose-600',
  },
  {
    icon: Download,
    title: '4K Export',
    description:
      'Download high-resolution images ready for social media, professional profiles, and print.',
    gradient: 'from-indigo-500 to-violet-600',
  },
]

export function FeatureCards() {
  return (
    <section id="features" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-white/60">
              <Sparkles className="h-3.5 w-3.5 text-violet-400" />
              Features
            </div>
            <h2 className="mt-6 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Everything you need for
              <br />
              <span className="text-gradient">perfect AI photography</span>
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-white/50">
              Professional-grade tools that make your generated photos indistinguishable from real DSLR shots.
            </p>
          </div>
        </FadeIn>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, i) => (
            <FadeIn key={feature.title} delay={i * 0.08}>
              <GlassCard hover className="group h-full p-6">
                <div
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${feature.gradient} shadow-lg transition-transform duration-300 group-hover:scale-110`}
                >
                  <feature.icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="mt-5 text-lg font-semibold text-white">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/50">{feature.description}</p>
              </GlassCard>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  )
}
