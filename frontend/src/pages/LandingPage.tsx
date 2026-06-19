import { useMemo, useState } from 'react'
import { Hero } from '../components/landing/Hero'
import { StudioSection } from '../components/landing/StudioSection'
import { FeatureCards } from '../components/landing/FeatureCards'
import { Pricing } from '../components/landing/Pricing'
import { Testimonials } from '../components/landing/Testimonials'

export function LandingPage() {
  const [prompt, setPrompt] = useState('')

  const studioProps = useMemo(() => ({ prompt, setPrompt }), [prompt])

  return (
    <div className="relative">
      <Hero />
      <StudioSection {...studioProps} />
      <FeatureCards />
      <Pricing />
      <Testimonials />
    </div>
  )
}
