import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const mainStages = [
  {
    id: 'opened',
    label: 'PR opened',
    branch: 'main-path',
    displays: 'Imported as OPEN. Checks start running; review state is pending.',
    action: 'Wait for automated checks to complete before pinging reviewers.',
  },
  {
    id: 'checks',
    label: 'Automated checks',
    branch: 'main-path',
    displays: 'CI status tracked (PASSING, FAILING, or PENDING) directly on the inbox row.',
    action: 'If checks pass, the PR moves to awaiting review. If they fail, it rises to your action inbox.',
  },
  {
    id: 'review-req',
    label: 'Review requested',
    branch: 'main-path',
    displays: 'Owner becomes MAINTAINER. Deprioritized below items that need your reply.',
    action: 'Leave it out of your immediate queue or set a follow-up reminder for next week.',
  },
  {
    id: 'changes',
    label: 'Changes requested',
    branch: 'main-path',
    displays: 'Elevated to Critical priority with reviewer comments and unresolved thread count.',
    action: 'Read the latest review evidence, address the feedback, and push new commits.',
  },
  {
    id: 'commits',
    label: 'New commits pushed',
    branch: 'main-path',
    displays: 'Snapshot updates timestamp and re-evaluates CI and stale review status.',
    action: 'Confirm checks pass on the new head commit and re-request review on GitHub.',
  },
  {
    id: 'approved',
    label: 'Approval received',
    branch: 'main-path',
    displays: 'Review shows APPROVED. Mergeability and branch protection state remain visible.',
    action: 'Verify no final merge conflicts appeared while waiting for the merge queue.',
  },
  {
    id: 'merged',
    label: 'Merged',
    branch: 'main-path',
    displays: 'Moves out of the active inbox into Analytics and your repository history.',
    action: 'Used to calculate your real time-to-merge and repository merge rate.',
  },
] as const

const alternateOutcomes = [
  {
    id: 'failed-ci',
    label: 'Failed checks',
    displays: 'High priority · CI failing badge.',
    action: 'Inspect the failing workflow log and reproduce locally before reviewers spend time on it.',
  },
  {
    id: 'conflict',
    label: 'Merge conflicts',
    displays: 'High priority · Merge conflict warning.',
    action: 'Rebase onto the upstream default branch and resolve conflicting files.',
  },
  {
    id: 'waiting',
    label: 'Waiting on maintainer',
    displays: 'Low priority · Owner: MAINTAINER.',
    action: 'Keep visible in Pull Requests without cluttering your daily action inbox.',
  },
  {
    id: 'closed',
    label: 'Closed without merging',
    displays: 'Archived from active work; counted in closed cohort denominator in Analytics.',
    action: 'Review maintainer notes if you plan to revisit the approach later.',
  },
] as const

export default function PullRequestLifecycle() {
  const [step, setStep] = useState(3)
  const [altId, setAltId] = useState<string | null>(null)

  const currentAlt = altId ? alternateOutcomes.find((a) => a.id === altId) : null
  const currentMain = mainStages[step]

  return (
    <section className="cd-chapter-band" id="lifecycle" aria-labelledby="lifecycle-title" data-reveal>
      <div className="cd-section-wrap">
        <div className="cd-chapter-head">
          <span className="cd-chapter-label">CHAPTER 03 · PULL REQUEST LIFECYCLE</span>
          <h2 id="lifecycle-title" className="cd-section-h2">
            What happens after opening a pull request?
          </h2>
          <p className="cd-section-sub">
            Scrub through a pull request’s branch progression or inspect alternate outcomes like failed
            checks and merge conflicts.
          </p>
        </div>

        <div className="cd-lifecycle-machine">
          <div className="lc-toolbar">
            <div className="lc-scrubber">
              <button
                type="button"
                aria-label="Previous stage"
                disabled={!altId && step === 0}
                onClick={() => {
                  setAltId(null)
                  setStep((s) => Math.max(0, s - 1))
                }}
              >
                <ChevronLeft />
              </button>
              <span className="cd-mono">
                {altId ? 'Alternate branch' : `Stage ${step + 1} of ${mainStages.length}`}
              </span>
              <button
                type="button"
                aria-label="Next stage"
                disabled={!altId && step === mainStages.length - 1}
                onClick={() => {
                  setAltId(null)
                  setStep((s) => Math.min(mainStages.length - 1, s + 1))
                }}
              >
                <ChevronRight />
              </button>
            </div>
            <input
              type="range"
              aria-label="Scrub pull request lifecycle"
              min={0}
              max={mainStages.length - 1}
              value={step}
              onChange={(e) => {
                setAltId(null)
                setStep(Number(e.target.value))
              }}
              className="lc-range"
            />
          </div>

          {/* Horizontal branch track */}
          <div className="lc-track" role="tablist" aria-label="Pull request stages">
            {mainStages.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={!altId && step === idx}
                className={`lc-node ${!altId && step === idx ? 'active' : ''} ${
                  !altId && idx < step ? 'passed' : ''
                }`}
                onClick={() => {
                  setAltId(null)
                  setStep(idx)
                }}
              >
                <span className="lc-idx cd-mono">0{idx + 1}</span>
                <span className="lc-label">{s.label}</span>
              </button>
            ))}
          </div>

          {/* Alternate branch forks */}
          <div className="lc-alt-row">
            <span className="cd-mono">ALTERNATE OUTCOMES:</span>
            {alternateOutcomes.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`lc-alt-pill ${altId === a.id ? 'active' : ''}`}
                onClick={() => setAltId(a.id)}
              >
                {a.label}
              </button>
            ))}
          </div>

          {/* Stage detail panel */}
          <div className="lc-detail">
            <div>
              <span className="cd-mono">WHAT CONTRIDECK DISPLAYS</span>
              <p>{currentAlt ? currentAlt.displays : currentMain.displays}</p>
            </div>
            <div>
              <span className="cd-mono">CONTRIBUTOR ACTION</span>
              <p>{currentAlt ? currentAlt.action : currentMain.action}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
