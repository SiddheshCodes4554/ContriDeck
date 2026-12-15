import { ArrowRight, Github } from 'lucide-react'
import { anchorItem } from '../data/storyData'
import BrandMark from './BrandMark'

export default function ClosingScene({
  user,
  busy,
  onConnect,
}: {
  user?: string
  busy: boolean
  onConnect: () => void
}) {
  return (
    <footer className="ed-closing" aria-labelledby="ed-closing-title">
      <div className="ed-wrap">
        <div className="ed-closing-grid">
          <div>
            <div className="ed-closing-marker">
              <span className="ed-mono">
                {anchorItem.repo} #{anchorItem.number} · MERGED
              </span>
              <svg viewBox="0 0 180 16" fill="none" aria-hidden="true">
                <line x1="0" y1="8" x2="170" y2="8" stroke="#333531" strokeWidth="2" />
                <line x1="0" y1="8" x2="170" y2="8" stroke="#FFBB66" strokeWidth="2" />
                <circle cx="170" cy="8" r="5" fill="#FFBB66" />
              </svg>
            </div>
            <h2 id="ed-closing-title" className="ed-h2-ink">
              Pick up your open contributions.
            </h2>
            <p className="ed-closing-sub">
              contriDeck requests public GitHub data only. It never posts, merges, or modifies
              anything on GitHub, and never sends your work to an AI service.
            </p>
            <div className="ed-closing-actions">
              <button
                type="button"
                className="ed-btn-amber"
                onClick={onConnect}
                disabled={busy}
              >
                <Github />
                {user ? 'Open workspace' : busy ? 'Connecting…' : 'Connect GitHub'}
              </button>
              <a href="/demo" className="ed-btn-ink-outline">
                Explore the demo <ArrowRight />
              </a>
            </div>
          </div>
        </div>

        <div className="ed-footer-bar">
          <BrandMark inverted />
          <nav className="ed-footer-links" aria-label="Legal and documentation">
            <a href="/privacy">Privacy</a>
            <a href="/terms">Terms</a>
            <a href="/help">Help</a>
            <a href="/changelog">Changelog</a>
            <a
              href="https://github.com/SiddheshCodes4554/ContriDeck"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub repository
            </a>
          </nav>
        </div>
      </div>
    </footer>
  )
}
