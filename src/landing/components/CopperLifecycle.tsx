import { useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { anchorItem } from '../data/storyData'

const stops = [
  {
    id: 'opened',
    num: '01',
    title: 'Review requested',
    github: 'PR opened against main; CI passes and @sam is requested for review.',
    contrideck: 'Marked Awaiting review (Low priority, owner: MAINTAINER). Leaves your daily queue clean.',
    action: 'No action needed from you yet.',
    state: 'OPEN · REVIEW_REQUIRED',
  },
  {
    id: 'changes',
    num: '02',
    title: 'Changes requested',
    github: '@sam asks for a regression test covering nested route segment invalidation.',
    contrideck: 'Promoted to Critical priority (owner: USER) with the reviewer quote surfaced.',
    action: 'Read the excerpt, add the regression test, and push.',
    state: 'OPEN · CHANGES_REQUESTED',
  },
  {
    id: 'updated',
    num: '03',
    title: 'Updated & green',
    github: 'New commit pushed; browser integration checks pass on head.',
    contrideck: 'Updated timestamp refreshes; priority lowers while maintainer re-reviews.',
    action: 'Wait for final approval on GitHub.',
    state: 'OPEN · CI PASSING',
  },
  {
    id: 'merged',
    num: '04',
    title: 'Merged to main',
    github: '@sam approves and merges #72841 into the default branch.',
    contrideck: 'Moves out of the active inbox into Analytics to measure your time to merge.',
    action: 'Complete — ready for your next contribution.',
    state: 'MERGED',
  },
] as const

export default function CopperLifecycle() {
  const [step, setStep] = useState(1)
  const current = stops[step]
  const nodeXs = [40, 173, 306, 440]

  return (
    <section className="mk-copper-band" id="lifecycle" aria-labelledby="mk-lc-title" data-reveal>
      <div className="mk-copper-beam" aria-hidden="true" />
      <div className="mk-wrap mk-copper-inner">
        <div className="mk-copper-grid">
          {/* Left Sticky Story Steps */}
          <div className="mk-copper-left">
            <span className="mk-copper-kicker mk-mono">
              FOLLOW ONE PR · ILLUSTRATIVE PROGRESSION
            </span>
            <h2 id="mk-lc-title" className="mk-h2-dark">
              From review request to merged—without losing context.
            </h2>
            <p className="mk-dark-sub">
              Step through <span className="mk-mono">{anchorItem.repo} #{anchorItem.number}</span>{' '}
              to see how GitHub state changes translate into clear next actions.
            </p>

            <div className="mk-lc-steps" role="tablist" aria-label="Pull request lifecycle stops">
              {stops.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={step === idx}
                  className={`mk-lc-step-card ${step === idx ? 'active' : ''}`}
                  onClick={() => setStep(idx)}
                >
                  <span className="mk-mono">{s.num}</span>
                  <div>
                    <strong>{s.title}</strong>
                    <p>{s.github}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right Copper-Lit Live State Card */}
          <div className="mk-copper-right">
            <div className="mk-copper-card">
              <div className="mk-cc-top">
                <span className="mk-mono">
                  {anchorItem.repo} #{anchorItem.number}
                </span>
                <span className="mk-cc-state mk-mono">{current.state}</span>
              </div>

              <svg className="mk-cc-svg" viewBox="0 0 480 48" fill="none" aria-hidden="true">
                <line x1="40" y1="24" x2="440" y2="24" stroke="#3B3129" strokeWidth="2" />
                <line
                  className="mk-cc-draw"
                  x1="40"
                  y1="24"
                  x2={nodeXs[step]}
                  y2="24"
                  stroke="#F2A65A"
                  strokeWidth="3"
                />
                {nodeXs.map((x, idx) => (
                  <circle
                    key={x}
                    cx={x}
                    cy="24"
                    r={idx === step ? 8 : 5}
                    fill={idx === step ? '#F2A65A' : idx < step ? '#F5EFE6' : '#181411'}
                    stroke={idx <= step ? '#F2A65A' : '#5E4D3E'}
                    strokeWidth="2"
                  />
                ))}
              </svg>

              <h3 className="mk-cc-title">{anchorItem.title}</h3>

              <div className="mk-cc-readouts">
                <div>
                  <span className="mk-mono">WHAT CHANGED ON GITHUB</span>
                  <p>{current.github}</p>
                </div>
                <div>
                  <span className="mk-mono">WHAT CONTRIDECK SHOWS</span>
                  <p>{current.contrideck}</p>
                </div>
                <div>
                  <span className="mk-mono">YOUR ACTION</span>
                  <p className="mk-cc-action">{current.action}</p>
                </div>
              </div>

              <div className="mk-cc-controls">
                <button
                  type="button"
                  disabled={step === 0}
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                >
                  <ChevronLeft /> Previous
                </button>
                <button
                  type="button"
                  className="mk-btn-copper"
                  onClick={() => setStep((s) => (s + 1) % stops.length)}
                >
                  {step === stops.length - 1 ? 'Replay progression' : 'Next stage'}
                  {step === stops.length - 1 ? <ArrowRight /> : <ChevronRight />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
