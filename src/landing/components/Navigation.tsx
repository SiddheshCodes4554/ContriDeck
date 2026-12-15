import { ArrowUpRight } from 'lucide-react'
import BrandMark from './BrandMark'

export default function Navigation({
  user,
  busy,
  onConnect,
}: {
  user?: string
  busy: boolean
  onConnect: () => void
}) {
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <header className="ed-nav">
        <div className="ed-nav-inner">
          <BrandMark />
          <nav aria-label="Primary" className="ed-nav-links">
            <a href="/#story">The story</a>
            <a href="/demo">Demo</a>
            <button
              type="button"
              className="ed-nav-signin"
              onClick={onConnect}
              disabled={busy}
            >
              {user ? 'Open workspace' : busy ? 'Connecting…' : 'Sign in'}
              <ArrowUpRight />
            </button>
          </nav>
        </div>
      </header>
    </>
  )
}
