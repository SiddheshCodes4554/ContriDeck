import { ArrowUpRight, Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import BrandMark from './BrandMark'
import { useScrollProgress } from '../motion/useMotion'

export default function Navigation({
  user,
  busy,
  onConnect,
}: {
  user?: string
  busy: boolean
  onConnect: () => void
}) {
  const { progress, scrolled } = useScrollProgress()
  const [open, setOpen] = useState(false)
  const navRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const onOutside = (e: MouseEvent) => {
      if (open && navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onOutside)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onOutside)
    }
  }, [open])

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <div
        className="cd-scroll-bar"
        aria-hidden="true"
        style={{ transform: `scaleX(${progress})` }}
      />
      <header className={`mk-nav ${scrolled ? 'scrolled' : ''}`} ref={navRef}>
        <div className="mk-nav-inner">
          <BrandMark />
          <nav
            id="mk-primary-nav"
            aria-label="Primary"
            className={`mk-nav-links ${open ? 'open' : ''}`}
            onClick={() => setOpen(false)}
          >
            <a href="/#router">Router</a>
            <a href="/#lifecycle">Lifecycle</a>
            <a href="/#capabilities">Capabilities</a>
            <a href="/#lookup">Lookup</a>
            <a href="/demo">Demo</a>
            <a
              href="https://github.com/SiddheshCodes4554/ContriDeck"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub <ArrowUpRight />
            </a>
          </nav>

          <div className="mk-nav-actions">
            <a href="/demo" className="mk-nav-demo-pill">
              Try demo
            </a>
            <button
              type="button"
              className="mk-btn-ink"
              onClick={onConnect}
              disabled={busy}
            >
              {user ? 'Workspace' : busy ? 'Connecting…' : 'Connect GitHub'}
            </button>
            <button
              type="button"
              className="mk-mobile-btn"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              aria-controls="mk-primary-nav"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
    </>
  )
}
