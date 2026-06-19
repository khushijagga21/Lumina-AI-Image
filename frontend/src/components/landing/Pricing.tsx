import { Check, Sparkles } from 'lucide-react'
import { Button } from '../ui/Button'
import { FadeIn } from '../ui/FadeIn'
import { GlassCard } from '../ui/GlassCard'
import { cn } from '../../lib/utils'

const plans = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    description: 'Perfect for trying out Lumina',
    credits: '5 credits/month',
    features: [
      '5 generations per month',
      '720p resolution',
      '1 reference photo',
      'Basic identity preservation',
      'Community support',
    ],
    cta: 'Get Started',
    popular: false,
  },
  {
    name: 'Pro',
    price: '$19',
    period: '/month',
    description: 'For creators and professionals',
    credits: '100 credits/month',
    features: [
      '100 generations per month',
      '4K resolution export',
      'Up to 10 reference photos',
      'Advanced identity controls',
      'Priority generation queue',
      'Prompt history & gallery',
      'Email support',
    ],
    cta: 'Start Pro Trial',
    popular: true,
  },
  {
    name: 'Enterprise',
    price: '$99',
    period: '/month',
    description: 'For teams and agencies',
    credits: 'Unlimited credits',
    features: [
      'Unlimited generations',
      '8K resolution export',
      'API access',
      'Custom model fine-tuning',
      'Dedicated account manager',
      'SSO & team management',
      'SLA guarantee',
    ],
    cta: 'Contact Sales',
    popular: false,
  },
]

export function Pricing() {
  return (
    <section id="pricing" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-white/60">
              <Sparkles className="h-3.5 w-3.5 text-violet-400" />
              Pricing
            </div>
            <h2 className="mt-6 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Simple, transparent
              <br />
              <span className="text-gradient">credit-based pricing</span>
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-white/50">
              Start free, upgrade when you need more. No hidden fees, cancel anytime.
            </p>
          </div>
        </FadeIn>

        <div className="mt-16 grid gap-8 lg:grid-cols-3">
          {plans.map((plan, i) => (
            <FadeIn key={plan.name} delay={i * 0.1}>
              <GlassCard
                className={cn(
                  'relative flex h-full flex-col p-8',
                  plan.popular && 'glow-ring border-violet-500/30',
                )}
                glow={plan.popular}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-violet-600 to-purple-600 px-4 py-1 text-xs font-semibold text-white">
                    Most Popular
                  </div>
                )}

                <div>
                  <h3 className="text-lg font-semibold text-white">{plan.name}</h3>
                  <p className="mt-1 text-sm text-white/50">{plan.description}</p>
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-white">{plan.price}</span>
                    <span className="text-white/50">{plan.period}</span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-violet-300">{plan.credits}</p>
                </div>

                <ul className="mt-8 flex-1 space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-sm text-white/60">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <Button
                  variant={plan.popular ? 'primary' : 'secondary'}
                  className="mt-8 w-full"
                  size="lg"
                >
                  {plan.cta}
                </Button>
              </GlassCard>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  )
}
