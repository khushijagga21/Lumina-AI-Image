import { useEffect, useState } from 'react'
import { Check, CreditCard, Sparkles, Zap } from 'lucide-react'
import { FadeIn } from '../../components/ui/FadeIn'
import { Button } from '../../components/ui/Button'
import { cn } from '../../lib/utils'
import { billingApi, type PlanInfo, type UsageInfo } from '../../lib/api'
import { useCredits } from '../../hooks/useCredits'

export function BillingPage() {
  const { credits } = useCredits()
  const [plan, setPlan] = useState<PlanInfo | null>(null)
  const [usage, setUsage] = useState<UsageInfo | null>(null)
  const [invoices, setInvoices] = useState<Array<{ id: string; amount_cents: number; status: string; invoice_date: string }>>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    Promise.all([billingApi.plan(), billingApi.usage(), billingApi.invoices()])
      .then(([p, u, inv]) => {
        setPlan(p)
        setUsage(u)
        setInvoices(inv.items)
      })
      .catch(() => {})
  }, [])

  const handleUpgrade = async (tier: 'pro' | 'enterprise') => {
    setLoading(true)
    try {
      const { checkout_url } = await billingApi.checkout(tier)
      window.location.href = checkout_url
    } finally {
      setLoading(false)
    }
  }

  const usedCredits = usage?.credits_used ?? 0
  const totalCredits = usage?.monthly_limit ?? credits?.monthly_credits ?? 5
  const remaining = usage?.credits_remaining ?? credits?.credits ?? 0
  const usagePercent = totalCredits > 0 ? (usedCredits / totalCredits) * 100 : 0

  const plans = [
    { tier: 'free' as const, name: 'Free', price: '$0', credits: 5, features: plan?.tier === 'free' ? plan.features : ['5 credits/month', '720p export'] },
    { tier: 'pro' as const, name: 'Pro', price: '$19', credits: 100, popular: true, features: ['100 credits/month', '4K export', 'Priority queue'] },
    { tier: 'enterprise' as const, name: 'Enterprise', price: '$99', credits: -1, features: ['Unlimited credits', '8K export', 'API access'] },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <FadeIn>
        <div className="glass rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-white/40">
                Current Plan
              </p>
              <h2 className="mt-1 text-xl font-bold capitalize text-zinc-900 dark:text-white">
                {plan?.name ?? credits?.plan ?? 'Free'}
              </h2>
              <p className="mt-1 text-sm text-zinc-500 dark:text-white/40">
                {remaining} of {totalCredits} credits remaining
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-violet-500/20 bg-violet-500/10 px-4 py-3">
              <Zap className="h-5 w-5 text-violet-600 dark:text-violet-400" />
              <div>
                <p className="text-sm font-semibold text-violet-700 dark:text-violet-300">
                  {remaining} credits
                </p>
                <p className="text-xs text-violet-600/70 dark:text-violet-400/70">Resets monthly</p>
              </div>
            </div>
          </div>
          <div className="mt-5">
            <div className="mb-1.5 flex justify-between text-xs text-zinc-500 dark:text-white/40">
              <span>Usage this month</span>
              <span>{usedCredits}/{totalCredits}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-purple-500 transition-all"
                style={{ width: `${Math.min(usagePercent, 100)}%` }}
              />
            </div>
          </div>
        </div>
      </FadeIn>

      <FadeIn delay={0.1}>
        <h3 className="mb-4 mt-8 text-lg font-semibold text-zinc-900 dark:text-white">Plans</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          {plans.map((p) => {
            const isCurrent = (credits?.plan ?? 'free') === p.tier
            return (
              <div
                key={p.tier}
                className={cn(
                  'glass relative rounded-2xl p-5',
                  p.popular && 'ring-2 ring-violet-500/40',
                )}
              >
                {p.popular && (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-violet-600 px-3 py-0.5 text-[10px] font-medium text-white">
                    Popular
                  </span>
                )}
                <h4 className="text-lg font-bold text-zinc-900 dark:text-white">{p.name}</h4>
                <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-white">
                  {p.price}<span className="text-sm font-normal text-zinc-500">/mo</span>
                </p>
                <ul className="mt-4 space-y-2">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-zinc-600 dark:text-white/60">
                      <Check className="h-4 w-4 shrink-0 text-violet-500" />
                      {f}
                    </li>
                  ))}
                </ul>
                {isCurrent ? (
                  <Button variant="secondary" className="mt-5 w-full" disabled>
                    Current plan
                  </Button>
                ) : p.tier !== 'free' ? (
                  <Button
                    className="mt-5 w-full"
                    onClick={() => handleUpgrade(p.tier)}
                    disabled={loading}
                  >
                    <Sparkles className="mr-2 h-4 w-4" />
                    Upgrade
                  </Button>
                ) : null}
              </div>
            )
          })}
        </div>
      </FadeIn>

      <FadeIn delay={0.2}>
        <h3 className="mb-4 mt-8 flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-white">
          <CreditCard className="h-5 w-5" />
          Invoice History
        </h3>
        <div className="glass overflow-hidden rounded-2xl">
          {invoices.length === 0 ? (
            <p className="p-6 text-center text-sm text-zinc-500 dark:text-white/40">No invoices yet</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-black/8 text-left text-xs text-zinc-500 dark:border-white/10 dark:text-white/40">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className="border-b border-black/5 dark:border-white/5">
                    <td className="px-4 py-3 text-zinc-700 dark:text-white/80">
                      {new Date(inv.invoice_date).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">${(inv.amount_cents / 100).toFixed(2)}</td>
                    <td className="px-4 py-3 capitalize">{inv.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </FadeIn>
    </div>
  )
}
