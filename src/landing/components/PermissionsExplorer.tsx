import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'

const topics = [
  {
    id: 'scopes',
    label: 'GitHub permissions',
    summary: 'Public contribution data only. contriDeck never posts, merges, or modifies GitHub.',
    facts: [
      ['Reads', 'Public authored pull requests, public authored issues, and open assigned issues.'],
      ['Private repositories', 'Not imported or displayed in the workspace.'],
      ['Write access', 'None. Notes, pins, snoozes, and reminders stay strictly inside contriDeck.'],
    ],
  },
  {
    id: 'storage',
    label: 'Where data lives',
    summary: 'Depends on whether you use the Demo, Public Lookup, Desktop launcher, or Hosted mode.',
    facts: [
      ['Demo & Public Lookup', 'No sign-in required. Preferences and notes stay in your current browser storage.'],
      ['Signed-in Hosted Mode', 'Preferences, notes, and snapshots are stored on the server; OAuth credentials are encrypted.'],
      ['Local Desktop Launcher', 'Uses your local GitHub CLI session and stores data in local SQLite.'],
    ],
  },
  {
    id: 'controls',
    label: 'Disconnecting & export',
    summary: 'You can export your workspace, disconnect GitHub, or delete stored data at any time.',
    facts: [
      ['Export & Delete', 'Open Settings in the workspace to export your data or delete your account.'],
      ['Disconnect', 'Removing your connection clears stored credentials from the server.'],
      ['GitHub Revocation', 'You can also revoke app authorization directly from GitHub Settings.'],
    ],
  },
] as const

export default function PermissionsExplorer() {
  const [activeId, setActiveId] = useState<string>('scopes')
  const active = topics.find((t) => t.id === activeId) || topics[0]

  return (
    <section className="cd-chapter-band" id="trust" aria-labelledby="trust-title" data-reveal>
      <div className="cd-section-wrap">
        <div className="cd-chapter-head">
          <span className="cd-chapter-label">CHAPTER 08 · TRANSPARENCY & PERMISSIONS</span>
          <h2 id="trust-title" className="cd-section-h2">
            What contriDeck reads—and what it never touches.
          </h2>
        </div>

        <div className="perm-shell">
          <div className="perm-tabs" role="tablist" aria-label="Permissions and data topics">
            {topics.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeId === t.id}
                className={activeId === t.id ? 'active' : ''}
                onClick={() => setActiveId(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="perm-panel" role="tabpanel">
            <p className="perm-summary">{active.summary}</p>
            <dl className="perm-facts">
              {active.facts.map(([k, v]) => (
                <div key={k}>
                  <dt className="cd-mono">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <div className="perm-links">
              <a href="/privacy">
                Privacy policy <ArrowUpRight />
              </a>
              <a href="/terms">
                Terms <ArrowUpRight />
              </a>
              <a href="/help">
                Setup & help <ArrowUpRight />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
