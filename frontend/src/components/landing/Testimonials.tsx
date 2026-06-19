import { Quote, Star } from 'lucide-react'
import { FadeIn } from '../ui/FadeIn'
import { GlassCard } from '../ui/GlassCard'

const testimonials = [
  {
    name: 'Sarah Chen',
    role: 'Content Creator · 2.1M followers',
    avatar: 'SC',
    rating: 5,
    text: 'Lumina completely changed my content game. The photos look so real my followers thought I hired a professional photographer. The identity preservation is uncanny.',
    gradient: 'from-violet-500 to-purple-600',
  },
  {
    name: 'Marcus Williams',
    role: 'Startup Founder',
    avatar: 'MW',
    rating: 5,
    text: 'I needed professional headshots for my entire team without a $10K photoshoot budget. Lumina delivered DSLR-quality results in minutes. Absolutely incredible.',
    gradient: 'from-blue-500 to-cyan-600',
  },
  {
    name: 'Elena Rodriguez',
    role: 'Wedding Photographer',
    avatar: 'ER',
    rating: 5,
    text: 'As a professional photographer, I was skeptical. But the skin texture, lighting, and depth of field are genuinely photorealistic. This is the future of portrait photography.',
    gradient: 'from-emerald-500 to-teal-600',
  },
  {
    name: 'James Park',
    role: 'LinkedIn Coach',
    avatar: 'JP',
    rating: 5,
    text: 'My clients use Lumina for LinkedIn headshots and the results are indistinguishable from studio photography. The before/after slider sells itself every time.',
    gradient: 'from-amber-500 to-orange-600',
  },
  {
    name: 'Aisha Patel',
    role: 'Travel Blogger',
    avatar: 'AP',
    rating: 5,
    text: 'I generated photos of myself at landmarks I have not visited yet for my travel blog planning. The realism is mind-blowing — pores, hair strands, everything.',
    gradient: 'from-pink-500 to-rose-600',
  },
  {
    name: 'David Kim',
    role: 'Marketing Director',
    avatar: 'DK',
    rating: 5,
    text: 'We replaced our entire stock photo budget with Lumina. Custom photos of our team in branded environments, generated in seconds. ROI was immediate.',
    gradient: 'from-indigo-500 to-violet-600',
  },
]

export function Testimonials() {
  return (
    <section id="testimonials" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-white/60">
              <Star className="h-3.5 w-3.5 text-violet-400" />
              Testimonials
            </div>
            <h2 className="mt-6 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Loved by creators
              <br />
              <span className="text-gradient">worldwide</span>
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-white/50">
              Join thousands of photographers, creators, and professionals who trust Lumina.
            </p>
          </div>
        </FadeIn>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((item, i) => (
            <FadeIn key={item.name} delay={i * 0.08}>
              <GlassCard hover className="flex h-full flex-col p-6">
                <Quote className="h-8 w-8 text-violet-500/30" />
                <p className="mt-4 flex-1 text-sm leading-relaxed text-white/60">
                  &ldquo;{item.text}&rdquo;
                </p>
                <div className="mt-6 flex items-center gap-1">
                  {Array.from({ length: item.rating }).map((_, j) => (
                    <Star key={j} className="h-4 w-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-3 border-t border-white/10 pt-4">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br ${item.gradient} text-xs font-bold text-white`}
                  >
                    {item.avatar}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{item.name}</p>
                    <p className="text-xs text-white/40">{item.role}</p>
                  </div>
                </div>
              </GlassCard>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  )
}
