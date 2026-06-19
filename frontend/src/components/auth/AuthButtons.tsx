import { SignedIn, SignedOut, UserButton } from '@clerk/clerk-react'
import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'

export function AuthButtons() {
  return (
    <>
      <SignedOut>
        <Link to="/sign-in">
          <Button variant="ghost" size="sm" className="hidden sm:inline-flex">
            Log in
          </Button>
        </Link>
        <Link to="/sign-up">
          <Button size="sm">Get Started</Button>
        </Link>
      </SignedOut>
      <SignedIn>
        <Link to="/dashboard">
          <Button variant="ghost" size="sm" className="hidden sm:inline-flex">
            Dashboard
          </Button>
        </Link>
        <UserButton
          afterSignOutUrl="/"
          appearance={{
            elements: {
              avatarBox: 'h-9 w-9',
              userButtonPopoverCard: 'border border-black/8 dark:border-white/10',
            },
          }}
        />
      </SignedIn>
    </>
  )
}
