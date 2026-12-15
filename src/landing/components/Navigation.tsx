import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Menu, X } from 'lucide-react'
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
    const onClickOutside = (e: MouseEvent) => {
      if (open && navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClickOutside)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClickOutside)
    }
  }, [open])

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <div
        className="cd-progress-rail"
        aria-hidden="true"
        style={{ transform: `scaleX(${progress})` }}
      />
      <header className={`cd-nav ${scrolled ? 'scrolled' : ''}`} ref={navRef}>
        <div className="cd-nav-inner">
          <BrandMark />
          <nav
            id="cd-primary-nav"
            aria-label="Primary"
            className={`cd-nav-links ${open ? 'open' : ''}`}
            onClick={() => setOpen(false)}
          >
            <a href="/#router">Router</a>
            <a href="/#inbox">Inbox</a>
            <a href="/#lifecycle">Lifecycle</a>
            <a href="/#explore">Lookup</a>
            <a href="/#analytics">Analytics</a>
            <a href="/demo" className="nav-demo-link">
              Demo
            </a>
            <a
              href="https://github.com/SiddheshCodes4554/ContriDeck"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub <ArrowUpRight />
            </a>
          </nav>
          <div className="cd-nav-actions">
            <button
              type="button"
              className="cd-btn-primary nav-cta"
              onClick={onConnect}
              disabled={busy}
            >
              {user ? 'Open workspace' : busy ? 'Connecting…' : 'Sign in'}
              <ArrowUpRight />
            </button>
            <button
              type="button"
              className="cd-mobile-toggle"
              aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={open}
              aria-controls="cd-primary-nav"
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
