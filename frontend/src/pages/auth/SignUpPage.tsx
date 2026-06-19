import { SignUp } from '@clerk/clerk-react'
import { AuthLayout } from '../../components/auth/AuthLayout'

export function SignUpPage() {
  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start generating ultra-realistic AI photos for free"
    >
      <SignUp
        routing="hash"
        signInUrl="/sign-in"
        forceRedirectUrl="/dashboard"
        fallbackRedirectUrl="/dashboard"
      />
    </AuthLayout>
  )
}
