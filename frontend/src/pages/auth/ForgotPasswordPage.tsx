import { useSignIn } from '@clerk/clerk-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Loader2, Mail } from 'lucide-react'
import { AuthLayout } from '../../components/auth/AuthLayout'
import { Button } from '../../components/ui/Button'
import { cn } from '../../lib/utils'

type Step = 'email' | 'code' | 'password' | 'done'

export function ForgotPasswordPage() {
  const { signIn, isLoaded, setActive } = useSignIn()
  const navigate = useNavigate()

  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const inputClass = cn(
    'w-full rounded-xl border border-black/8 bg-black/[0.02] px-3.5 py-2.5 text-sm',
    'text-zinc-900 placeholder:text-zinc-400 focus:border-violet-500/40 focus:outline-none focus:ring-2 focus:ring-violet-500/20',
    'dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:placeholder:text-white/30',
  )

  const sendResetCode = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isLoaded || !signIn) return

    setLoading(true)
    setError('')

    try {
      await signIn.create({
        strategy: 'reset_password_email_code',
        identifier: email,
      })
      setStep('code')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send reset code'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isLoaded || !signIn) return

    setLoading(true)
    setError('')

    try {
      const result = await signIn.attemptFirstFactor({
        strategy: 'reset_password_email_code',
        code,
      })

      if (result.status === 'needs_new_password') {
        setStep('password')
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Invalid verification code'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  const resetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isLoaded || !signIn) return

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    setLoading(true)
    setError('')

    try {
      const result = await signIn.resetPassword({ password })

      if (result.status === 'complete' && result.createdSessionId) {
        await setActive({ session: result.createdSessionId })
        setStep('done')
        setTimeout(() => navigate('/dashboard'), 1500)
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to reset password'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle={
        step === 'email'
          ? "We'll send a verification code to your email"
          : step === 'code'
            ? 'Enter the code sent to your email'
            : step === 'password'
              ? 'Choose a new secure password'
              : 'Password updated successfully'
      }
    >
      <Link
        to="/sign-in"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-zinc-500 transition hover:text-violet-600 dark:text-white/50 dark:hover:text-violet-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to sign in
      </Link>

      {error && (
        <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {step === 'email' && (
        <form onSubmit={sendResetCode} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-white/60">
              Email address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={cn(inputClass, 'pl-10')}
              />
            </div>
          </div>
          <Button type="submit" className="w-full" loading={loading} disabled={!isLoaded}>
            Send reset code
          </Button>
        </form>
      )}

      {step === 'code' && (
        <form onSubmit={verifyCode} className="space-y-4">
          <div>
            <label htmlFor="code" className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-white/60">
              Verification code
            </label>
            <input
              id="code"
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter 6-digit code"
              className={inputClass}
              autoComplete="one-time-code"
            />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Verify code
          </Button>
          <button
            type="button"
            onClick={() => { setStep('email'); setCode(''); setError('') }}
            className="w-full text-center text-xs text-zinc-500 hover:text-violet-600 dark:text-white/40 dark:hover:text-violet-400"
          >
            Didn&apos;t receive a code? Try again
          </button>
        </form>
      )}

      {step === 'password' && (
        <form onSubmit={resetPassword} className="space-y-4">
          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-white/60">
              New password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className={inputClass}
              autoComplete="new-password"
            />
          </div>
          <div>
            <label htmlFor="confirm" className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-white/60">
              Confirm password
            </label>
            <input
              id="confirm"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat your password"
              className={inputClass}
              autoComplete="new-password"
            />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Reset password
          </Button>
        </form>
      )}

      {step === 'done' && (
        <div className="flex flex-col items-center py-8 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15">
            <Loader2 className="h-7 w-7 text-emerald-500" />
          </div>
          <p className="mt-4 text-sm font-medium text-zinc-800 dark:text-white">
            Redirecting to dashboard…
          </p>
        </div>
      )}
    </AuthLayout>
  )
}
