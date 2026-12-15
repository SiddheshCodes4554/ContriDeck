import { useEffect, useState } from 'react'
import { ArrowDown, ArrowRight, Github } from 'lucide-react'
import { anchorItem } from '../data/storyData'
import { useReducedMotion } from '../motion/useMotion'

export default function Hero({
  user,
  busy,
  onConnect,
}: {
  user?: string
  busy: boolean
  onConnect: () => void
}) {
  const reduced = useReducedMotion()
  const [shifted, setShifted] = useState(reduced)

  useEffect(() => {
    if (reduced) {
      setShifted(true)
      return
    }
    const timer = setTimeout(() => setShifted(true), 420)
    return () => clearTimeout(timer)
  }, [reduced])

  const excerpt =
    anchorItem.events?.[0]?.text.replace(/^CHANGES_REQUESTED - /, '') ||
    'Please cover the case where the segment is invalidated during navigation.'

  return (
    <section className="ed-hero" aria-labelledby="ed-hero-title">
      <div className="ed-wrap">
        <div className="ed-hero-spread">
          <div className="ed-hero-left">
            <h1 id="ed-hero-title" className="ed-h1">
              You opened
              <br />
              the PR.
              <br />
              <span>Then what?</span>
            </h1>
            <p className="ed-lead">
              Track reviews, failing checks, and assigned issues across the GitHub projects you
              contribute to. See what needs your attention when you sit down to work.
            </p>

            <div className="ed-hero-actions">
              <a href="#story" className="ed-btn-primary">
                See what needs a reply <ArrowDown />
              </a>
              <button
                type="button"
                className="ed-btn-secondary"
                onClick={onConnect}
                disabled={busy}
              >
                <Github />
                {user ? 'Open workspace' : busy ? 'Connecting…' : 'Connect GitHub'}
              </button>
            </div>

            <div className="ed-hero-alt-links">
              <a href="/demo">
                Open full demo <ArrowRight />
              </a>
              <a href="#lookup">
                Look up a public profile <ArrowRight />
              </a>
            </div>
          </div>

          <div className="ed-hero-right">
            <figure className="ed-anchor-plate" aria-label="Sample pull request state change">
              <div className="ed-plate-top">
                <span className="ed-mono">{anchorItem.repo}</span>
                <span className="ed-mono">#{anchorItem.number}</span>
              </div>

              <svg
                className={`ed-anchor-svg ${shifted ? 'drawn' : ''}`}
                viewBox="0 0 320 26"
                fill="none"
                aria-hidden="true"
              >
                <line x1="0" y1="13" x2="320" y2="13" stroke="#CCC7BA" strokeWidth="1.5" />
                <path
                  className="ed-connector-draw"
                  d="M 8 13 L 296 13"
                  stroke="#C63520"
                  strokeWidth="2"
                />
                <circle cx="8" cy="13" r="3.5" fill="#181816" />
                <circle cx="296" cy="13" r="4.5" fill={shifted ? '#C63520' : '#605E55'} />
              </svg>

              <div className="ed-plate-status-row">
                <span className="ed-mono ed-status-from">Awaiting review</span>
                <span className="ed-mono ed-status-arrow" aria-hidden="true">→</span>
                <span className={`ed-mono ed-status-to ${shifted ? 'active' : ''}`}>
                  Changes requested
                </span>
              </div>

              <h2 className="ed-plate-title">{anchorItem.title}</h2>

              <blockquote className="ed-plate-excerpt">
                “{excerpt}”
                <cite className="ed-mono">— @sam, reviewer · illustrative sample</cite>
              </blockquote>
            </figure>
          </div>
        </div>
      </div>
    </section>
  )
}
