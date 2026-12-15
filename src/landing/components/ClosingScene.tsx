import { ArrowRight, Github } from 'lucide-react'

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
    <section className="cd-closing" aria-labelledby="closing-title" data-reveal>
      <div className="cd-section-wrap cd-closing-grid">
        <div className="cd-closing-copy">
          <span className="cd-chapter-label">CHAPTER 09 · CHECK IN ON YOUR OPEN WORK</span>
          <h2 id="closing-title" className="cd-closing-h2">
            Pick up where you left off.
          </h2>
          <p className="cd-chapter-p">
            Connect your GitHub account to sync public pull requests and assigned issues, or open the
            interactive demo workspace right away.
          </p>
          <div className="cd-closing-actions">
            <button type="button" className="cd-btn-primary" onClick={onConnect} disabled={busy}>
              <Github />
              {user ? 'Open workspace' : busy ? 'Connecting…' : 'Connect GitHub'}
            </button>
            <a href="/demo" className="cd-btn-secondary dark-sec">
              Open interactive demo <ArrowRight />
            </a>
          </div>
        </div>

        {/* SVG Merge Resolution Graphic */}
        <svg
          className="cd-closing-svg"
          viewBox="0 0 360 220"
          fill="none"
          aria-hidden="true"
        >
          <path d="M24 44 C130 44, 150 110, 260 110" stroke="#7D7F7A" strokeWidth="2" strokeDasharray="5 5" />
          <path d="M24 110 L260 110" stroke="#E9431F" strokeWidth="3" />
          <path d="M24 176 C130 176, 150 110, 260 110" stroke="#7D7F7A" strokeWidth="2" strokeDasharray="5 5" />
          <path d="M260 110 L336 110" stroke="#F5F4EE" strokeWidth="3" />
          <circle cx="24" cy="44" r="5" fill="#7D7F7A" />
          <circle cx="24" cy="110" r="6" fill="#E9431F" />
          <circle cx="24" cy="176" r="5" fill="#7D7F7A" />
          <circle cx="260" cy="110" r="8" fill="#E9431F" stroke="#151614" strokeWidth="3" />
          <rect x="284" y="92" width="52" height="36" rx="6" fill="#232522" stroke="#474A44" />
          <text x="310" y="114" textAnchor="middle" fill="#F5F4EE" fontSize="11" fontFamily="IBM Plex Mono, monospace">
            INBOX
          </text>
        </svg>
      </div>
    </section>
  )
}
