import { ArrowRight, Github } from 'lucide-react'
import BrandMark from './BrandMark'

export default function FolderFooter({
  user,
  busy,
  onConnect,
}: {
  user?: string
  busy: boolean
  onConnect: () => void
}) {
  return (
    <footer className="mk-footer">
      <div className="mk-wrap mk-footer-top">
        {/* Oversized Tactile Folder/Deck SVG Artwork (Inspired by Reference 1) */}
        <div className="mk-footer-art" aria-hidden="true">
          <svg viewBox="0 0 320 220" fill="none">
            <rect
              x="28"
              y="32"
              width="210"
              height="146"
              rx="14"
              transform="rotate(-5 28 32)"
              fill="#EE5836"
              stroke="#141413"
              strokeWidth="2.5"
            />
            <rect
              x="54"
              y="48"
              width="218"
              height="146"
              rx="14"
              transform="rotate(2 54 48)"
              fill="#F2C94C"
              stroke="#141413"
              strokeWidth="2.5"
            />
            <rect
              x="76"
              y="62"
              width="216"
              height="142"
              rx="14"
              fill="#FAF6EC"
              stroke="#141413"
              strokeWidth="2.5"
            />
            <line x1="98" y1="98" x2="224" y2="98" stroke="#141413" strokeWidth="2.5" />
            <line x1="98" y1="126" x2="262" y2="126" stroke="#CCC7BA" strokeWidth="2.5" />
            <line x1="98" y1="150" x2="236" y2="150" stroke="#CCC7BA" strokeWidth="2.5" />
            <circle cx="256" cy="98" r="10" fill="#128A5B" stroke="#141413" strokeWidth="2.5" />
          </svg>
        </div>

        <div className="mk-footer-cols">
          <div className="mk-footer-cta-col">
            <BrandMark />
            <p>
              One calm desk for every public pull request, failing CI check, and open-source
              program milestone.
            </p>
            <div className="mk-footer-btns">
              <button
                type="button"
                className="mk-btn-ink"
                onClick={onConnect}
                disabled={busy}
              >
                <Github />
                {user ? 'Open workspace' : busy ? 'Connecting…' : 'Connect GitHub'}
              </button>
              <a href="/demo" className="mk-btn-ghost">
                Explore demo <ArrowRight />
              </a>
            </div>
          </div>

          <div className="mk-footer-dir">
            <div>
              <span className="mk-mono">WORKSPACE</span>
              <a href="/demo/inbox">Action inbox</a>
              <a href="/demo/analytics">Merge analytics</a>
              <a href="/demo/discover">Issue discovery</a>
              <a href="/demo/programs">GSoC programs</a>
            </div>
            <div>
              <span className="mk-mono">PROJECT</span>
              <a href="/privacy">Privacy</a>
              <a href="/terms">Terms</a>
              <a href="/help">Setup & help</a>
              <a href="/changelog">Changelog</a>
              <a
                href="https://github.com/SiddheshCodes4554/ContriDeck"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub repository
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="mk-wrap mk-footer-bottom">
        <span className="mk-mono">contriDeck · Public GitHub contribution tracker</span>
        <span className="mk-mono">No AI · No email notifications · Read-only GitHub scopes</span>
      </div>
    </footer>
  )
}
