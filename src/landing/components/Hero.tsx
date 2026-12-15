import { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CircleCheck,
  CircleX,
  GitBranch,
  Github,
  GitMerge,
  GitPullRequest,
  Inbox,
  MessageSquareText,
  TriangleAlert,
} from 'lucide-react'
import { assess, ago } from '../../engine'
import { heroStageModules } from '../data/storyData'

export default function Hero({
  user,
  busy,
  onConnect,
}: {
  user?: string
  busy: boolean
  onConnect: () => void
}) {
  const [selectedModId, setSelectedModId] = useState<string>('inbox')
  const activeMod =
    heroStageModules.find((m) => m.id === selectedModId) || heroStageModules[0]
  const activeAssess = assess(activeMod.item)

  return (
    <section className="mk-hero" aria-labelledby="mk-hero-title">
      <div className="mk-wrap">
        <div className="mk-hero-copy">
          <div className="mk-hero-eyebrow">
            <span className="mk-live-pill">
              <span className="mk-dot" aria-hidden="true" />
              Public GitHub Contribution Workspace
            </span>
          </div>

          <h1 id="mk-hero-title" className="mk-h1">
            You opened
            <span className="mk-sticker coral" aria-hidden="true">
              <GitPullRequest />
            </span>
            the PR.
            <br />
            Keep
            <span className="mk-sticker gold" aria-hidden="true">
              <MessageSquareText />
            </span>
            track of
            <span className="mk-sticker cobalt" aria-hidden="true">
              <GitMerge />
            </span>
            what’s next.
          </h1>

          <p className="mk-hero-sub">
            Track review requests, failing CI checks, merge conflicts, and assigned issues across all
            your public GitHub repositories in one organized desk—without drowning in notifications.
          </p>

          <div className="mk-hero-ctas">
            <a href="#router" className="mk-btn-ink-lg">
              Explore live router <ArrowRight />
            </a>
            <button
              type="button"
              className="mk-btn-paper-lg"
              onClick={onConnect}
              disabled={busy}
            >
              <Github />
              {user ? 'Open workspace' : busy ? 'Connecting…' : 'Connect GitHub'}
            </button>
          </div>

          <div className="mk-hero-sublinks">
            <a href="/demo">
              Open interactive demo <ArrowUpRight />
            </a>
            <a href="#lookup">
              Look up a public @username <ArrowRight />
            </a>
          </div>
        </div>

        {/* CENTERPIECE INTERACTIVE APPLICATION STAGE (Inspired by Reference 1) */}
        <div className="mk-stage-frame" aria-label="Interactive workspace preview">
          <div className="mk-stage-left">
            <div className="mk-stage-topbar">
              <div className="mk-stage-brand">
                <span className="mk-mono">contriDeck · Sample Workspace</span>
              </div>
              <div className="mk-stage-tabs">
                <span className="active">Action Inbox</span>
                <span>Analytics</span>
                <span>Discover</span>
              </div>
            </div>

            <div className="mk-stage-grid" role="tablist" aria-label="Workspace modules">
              {heroStageModules.map((mod) => {
                const isSelected = mod.id === activeMod.id
                return (
                  <button
                    key={mod.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`mk-mod-card tone-${mod.tone} ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedModId(mod.id)}
                  >
                    <div className="mk-mod-visual">
                      <span className="mk-mod-pill">{mod.count}</span>
                      <div className="mk-mod-icon">
                        {mod.id === 'inbox' ? (
                          <Inbox />
                        ) : mod.id === 'ci' ? (
                          <CircleX />
                        ) : mod.id === 'conflicts' ? (
                          <TriangleAlert />
                        ) : mod.id === 'assigned' ? (
                          <GitBranch />
                        ) : mod.id === 'waiting' ? (
                          <GitPullRequest />
                        ) : (
                          <CircleCheck />
                        )}
                      </div>
                    </div>
                    <div className="mk-mod-body">
                      <strong>{mod.label}</strong>
                      <span className="mk-mono">
                        {mod.item.repo} #{mod.item.number}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right Docked Evidence Inspector */}
          <aside className="mk-stage-drawer" aria-label="Selected module evidence">
            <div className="mk-drawer-head">
              <span className="mk-mono">EVIDENCE INSPECTOR</span>
              <span className="mk-drawer-badge">{activeAssess.priority}</span>
            </div>

            <div className="mk-drawer-bubble">
              <span className="mk-mono">
                {activeMod.item.repo} #{activeMod.item.number} · {ago(activeMod.item.updated)}
              </span>
              <h3>{activeMod.item.title}</h3>
              <p>
                {activeMod.item.events?.[0]?.text.replace(/^CHANGES_REQUESTED - /, '') ||
                  activeMod.note}
              </p>
            </div>

            <div className="mk-drawer-next">
              <span className="mk-mono">SUGGESTED ACTION</span>
              <p>{activeAssess.next}</p>
            </div>

            <div className="mk-drawer-footer">
              <a href={activeMod.route} className="mk-drawer-link">
                Inspect in full demo <ArrowUpRight />
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}
