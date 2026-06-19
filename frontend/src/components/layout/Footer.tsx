import { Globe, Mail, MessageSquare, Sparkles, X } from 'lucide-react'
import { FadeIn } from '../ui/FadeIn'

const footerLinks = {
  Product: ['Features', 'Pricing', 'API', 'Changelog'],
  Company: ['About', 'Blog', 'Careers', 'Press'],
  Resources: ['Documentation', 'Tutorials', 'Community', 'Support'],
  Legal: ['Privacy', 'Terms', 'Cookies', 'Licenses'],
}

const socialLinks = [
  { icon: X, href: '#', label: 'X' },
  { icon: Globe, href: '#', label: 'Website' },
  { icon: Mail, href: '#', label: 'Email' },
  { icon: MessageSquare, href: '#', label: 'Support' },
]

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-surface-900/50">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="grid gap-12 lg:grid-cols-6">
            <div className="lg:col-span-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600">
                  <Sparkles className="h-4 w-4 text-white" />
                </div>
                <span className="text-xl font-semibold text-white">Lumina</span>
              </div>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/50">
                Ultra-realistic AI photo generation that preserves your identity.
                Create DSLR-quality photographs from your photos and imagination.
              </p>
              <div className="mt-6 flex gap-3">
                {socialLinks.map(({ icon: Icon, href, label }) => (
                  <a
                    key={label}
                    href={href}
                    aria-label={label}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/50 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            </div>

            {Object.entries(footerLinks).map(([category, links]) => (
              <div key={category}>
                <h4 className="text-sm font-semibold text-white">{category}</h4>
                <ul className="mt-4 space-y-3">
                  {links.map((link) => (
                    <li key={link}>
                      <a
                        href="#"
                        className="text-sm text-white/50 transition hover:text-white"
                      >
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </FadeIn>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row">
          <p className="text-sm text-white/40">
            &copy; {new Date().getFullYear()} Lumina AI. All rights reserved.
          </p>
          <p className="text-sm text-white/40">
            Made with precision for photographers and creators worldwide.
          </p>
        </div>
      </div>
    </footer>
  )
}
