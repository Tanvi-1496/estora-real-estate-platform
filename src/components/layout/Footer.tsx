import { ArrowRight, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Brand } from '../common/Brand'
import { ENABLE_AI_HUB, ui } from '../../utils/constants'

export function Footer() {
  const [email, setEmail] = useState('')

  function handleNewsletter(e: FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    toast.success('Thanks for subscribing to the ESTORA edit.')
    setEmail('')
  }

  return (
    <footer className="bg-deep text-white">
      <div className={`${ui.wrap} grid gap-7 pt-11 pb-9 sm:grid-cols-2 lg:grid-cols-[1.2fr_.7fr_.85fr_1.25fr]`}>
        <div>
          <Brand light />
          <p className="mt-2 text-ivory">Find a place that feels like yours.</p>
        </div>

        <div>
          <h2 className="mb-2 font-semibold text-[#edcf94]">Explore</h2>
          <Link className="flex min-h-11 items-center hover:underline" to="/properties">
            Properties
          </Link>
          {ENABLE_AI_HUB && (
            <Link className="flex min-h-11 items-center hover:underline" to="/ai">
              AI Property Hub
            </Link>
          )}
          <Link className="flex min-h-11 items-center hover:underline" to="/properties/new">
            List your property
          </Link>
        </div>

        <div>
          <h2 className="mb-2 font-semibold text-[#edcf94]">Get in touch</h2>
          <a className="inline-flex min-h-11 items-center gap-2 hover:underline" href="mailto:hello@estora.in">
            <Mail className="size-[17px]" aria-hidden="true" />
            hello@estora.in
          </a>
          <div className="mt-1 flex gap-2">
            {[
              { label: 'Instagram', url: 'https://www.instagram.com/', glyph: '◎' },
              { label: 'LinkedIn', url: 'https://www.linkedin.com/', glyph: 'in' },
            ].map((item) => (
              <a
                key={item.label}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                aria-label={item.label}
                className={`${ui.iconButton} border border-white/35 font-semibold hover:bg-white/15`}
              >
                {item.glyph}
              </a>
            ))}
          </div>
        </div>

        <form onSubmit={handleNewsletter}>
          <h2 className="mb-2 font-semibold text-[#edcf94]">The ESTORA edit</h2>
          <p className="mb-3 leading-6">New homes and neighborhood notes.</p>
          <div className="flex gap-2">
            <input
              className={`${ui.field} text-ink`}
              aria-label="Newsletter email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              required
            />
            <button
              type="submit"
              className="grid size-11 shrink-0 place-items-center rounded-md bg-gold text-deep transition hover:brightness-95"
              aria-label="Join newsletter"
            >
              <ArrowRight className="size-5" />
            </button>
          </div>
        </form>
      </div>

      <div className="border-t border-white/20">
        <p className={`${ui.wrap} py-5 text-ivory`}>
          © {new Date().getFullYear()} ESTORA · Curated Indian Real Estate Platform
        </p>
      </div>
    </footer>
  )
}

export default Footer
