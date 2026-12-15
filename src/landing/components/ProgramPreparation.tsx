import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'

const milestones = [
  {
    phase: 'Month 01',
    title: 'Organization shortlist & setup notes',
    detail: 'Compare candidate organizations, record build steps, and note active maintainers in one place.',
    items: ['Shortlisted 3 target repositories', 'Recorded local test commands', 'Read CONTRIBUTING.md rules'],
  },
  {
    phase: 'Month 02',
    title: 'Consistent pull requests',
    detail: 'Track first bug fixes and documentation patches across organizations without losing review threads.',
    items: ['2 merged PRs in target repo', '1 open PR awaiting maintainer review', 'Logged feedback notes per review'],
  },
  {
    phase: 'Month 03',
    title: 'Proposal drafts & milestones',
    detail: 'Keep private proposal outlines, timeline milestones, and personal tasks alongside your contribution history.',
    items: ['Drafted scope & weekly deliverables', 'Linked merged PRs as prior work', 'Set pre-submission review reminders'],
  },
] as const

export default function ProgramPreparation() {
  const [activePhase, setActivePhase] = useState(1)
  const current = milestones[activePhase]

  return (
    <section className="cd-chapter-band dark-band" id="programs" aria-labelledby="programs-title" data-reveal>
      <div className="cd-section-wrap">
        <div className="cd-two-col">
          <div className="cd-chapter-copy">
            <span className="cd-chapter-label">CHAPTER 07 · OPEN-SOURCE PROGRAMS & GSOC</span>
            <h2 id="programs-title" className="cd-section-h2">
              Build a contribution history you can actually review.
            </h2>
            <p className="cd-chapter-p">
              Preparing for Google Summer of Code or similar programs takes months of steady
              contributions across unfamiliar codebases. contriDeck keeps organization notes,
              contribution history, milestones, and private tasks together—without mixing personal
              prep into public GitHub comments.
            </p>
            <a href="/demo/programs" className="cd-btn-secondary dark-sec">
              Open Programs in demo <ArrowUpRight />
            </a>
          </div>

          <div className="prog-planner">
            <div className="prog-tabs" role="tablist" aria-label="Preparation timeline">
              {milestones.map((m, idx) => (
                <button
                  key={m.phase}
                  type="button"
                  role="tab"
                  aria-selected={activePhase === idx}
                  className={activePhase === idx ? 'active' : ''}
                  onClick={() => setActivePhase(idx)}
                >
                  <span className="cd-mono">{m.phase}</span>
                  <strong>{m.title}</strong>
                </button>
              ))}
            </div>

            <div className="prog-detail">
              <span className="cd-mono">{current.phase} · EXAMPLE WORKFLOW</span>
              <h3>{current.title}</h3>
              <p>{current.detail}</p>
              <ul>
                {current.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
