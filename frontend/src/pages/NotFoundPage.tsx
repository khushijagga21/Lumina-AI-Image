import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { GlassCard } from '../components/ui/GlassCard'

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <GlassCard className="p-10 text-center">
        <p className="text-sm font-medium text-violet-300">404</p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Page not found
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm text-white/50">
          The page you’re looking for does not exist. Head back to the landing page.
        </p>
        <div className="mt-8 flex justify-center">
          <Link to="/">
            <Button variant="secondary">
              <ArrowLeft className="h-4 w-4" />
              Back to home
            </Button>
          </Link>
        </div>
      </GlassCard>
    </div>
  )
}

