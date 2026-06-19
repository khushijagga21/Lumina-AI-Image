import { SignIn } from '@clerk/clerk-react'
import { Link, useLocation } from 'react-router-dom'
import { AuthLayout } from '../../components/auth/AuthLayout'

export function SignInPage() {
  const location = useLocation()
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname ?? '/dashboard'

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue creating amazing photos"
    >
      <SignIn
        routing="hash"
        signUpUrl="/sign-up"
        forceRedirectUrl={from}
        fallbackRedirectUrl="/dashboard"
      />
      <p className="mt-4 text-center text-sm text-zinc-500 dark:text-white/40">
        <Link
          to="/forgot-password"
          className="font-medium text-violet-600 hover:text-violet-500 dark:text-violet-400"
        >
          Forgot your password?
        </Link>
      </p>
    </AuthLayout>
  )
}
