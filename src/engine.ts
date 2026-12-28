import type { Item, Meta } from './types'
export const version = '1.0'
export const days = 86400000
export const active = (i: Item) => ['OPEN', 'DRAFT'].includes(i.state)
export const age = (t: string) => (Date.now() - Date.parse(t)) / days
/** Time since `t`, or 'unknown' if `t` is not a date or is ahead by more than an hour of clock difference. */
export const ago = (t: string) => {
  const d = age(t)
  if (!(d >= -1 / 24)) return 'unknown'
  return d >= 1
    ? Math.floor(d) + 'd'
    : d >= 1 / 24
      ? Math.floor(d * 24) + 'h'
      : d >= 1 / 1440
        ? Math.floor(d * 1440) + 'm'
        : 'now'
}
export const archived = (i: Item, m: Meta = {}) => m.archive === i.updated
export const asleep = (m: Meta = {}) => !!m.snooze && age(m.snooze) < 0
export const bands = ['Critical', 'High', 'Normal', 'Low', 'Informational']
export function assess(i: Item, m: Meta = {}, now = Date.now()) {
  const findings: [number, string, string][] = []
  if (active(i)) {
    if (i.review === 'CHANGES_REQUESTED')
      findings.push([90, 'Changes requested', 'Read the latest review and address the requested changes.'])
    if (i.ci === 'FAILING')
      findings.push([85, 'CI failing', 'Inspect the failing workflow and reproduce the error locally.'])
    if (i.merge === 'CONFLICTING')
      findings.push([80, 'Merge conflict', 'Compare your branch with the base and resolve conflicts.'])
    if (i.threads)
      findings.push([65, 'Unresolved threads', 'Review the open conversations and check who needs to reply.'])
    if (i.type === 'issue' && i.assigned && m.stage !== 'Completed' && m.stage !== 'Not pursuing')
      findings.push([45, 'Assigned to you', 'Check the discussion and plan the next step.'])
  }
  if (m.due && Date.parse(m.due) <= now)
    findings.push([75, 'Follow-up due', 'Check your private reminder and the latest activity.'])
  findings.sort((a, b) => b[0] - a[0])
  const pending = i.ci === 'PENDING',
    waiting = i.review === 'REVIEW_REQUIRED' && i.state === 'OPEN'
  const owner = findings.length
    ? 'USER'
    : ['MERGED', 'CLOSED'].includes(i.state)
      ? 'NONE'
      : pending
        ? 'AUTOMATION'
        : waiting
          ? 'MAINTAINER'
          : i.state === 'DRAFT'
            ? 'OPTIONAL'
            : 'UNKNOWN'
  const [base, reason, next] =
    findings[0] ??
    (owner === 'NONE'
      ? [0, i.state === 'MERGED' ? 'Merged' : 'Closed', 'No further action required.']
      : pending
        ? [5, 'Checks pending', 'Wait for checks to finish.']
        : waiting
          ? [10, 'Awaiting review', 'Allow time for the review.']
          : i.review === 'APPROVED'
            ? [5, 'Approved', 'Verify current merge requirements on GitHub.']
            : i.state === 'DRAFT'
              ? [20, 'Draft', 'Finish preparing the draft.']
              : [0, 'No confirmed action', 'Check GitHub for additional context.'])
  const manual = m.priority && bands.includes(m.priority) ? m.priority : null
  const priority = manual ?? bands[base >= 90 ? 0 : base >= 70 ? 1 : base >= 40 ? 2 : base >= 10 ? 3 : 4]
  const signals = findings.map((f) => f[1])
  if (manual) signals.push('Personal priority: ' + manual)
  return {
    score: (5 - bands.indexOf(priority)) * 100 + base,
    owner,
    reason,
    next,
    priority,
    signals,
    version,
  }
}
export function outcomes(rows: Item[]) {
  const prs = rows.filter((i) => i.type === 'pr'),
    merged = prs.filter((i) => i.state === 'MERGED'),
    terminal = merged.length + prs.filter((i) => i.state === 'CLOSED').length
  const times = merged
    .filter((i) => i.mergedAt)
    .map((i) => (Date.parse(i.mergedAt!) - Date.parse(i.created)) / days)
    .filter((n) => n >= 0)
    .sort((a, b) => a - b)
  const n = times.length
  return {
    terminal,
    merged: merged.length,
    rate: terminal ? Math.round((100 * merged.length) / terminal) : null,
    median: n ? (times[Math.floor(n / 2)] + times[Math.floor((n - 1) / 2)]) / 2 : null,
    n,
  }
}
