import { active, archived, asleep, assess, days } from './engine'
import type { Conversation, Item, Meta, Prefs } from './types'

export const bot = (c: Conversation) => !!c.bot || /\[bot\]$|^coderabbitai$/i.test(c.actor)
export function feedback(i: Item, login: string) {
  const own = (actor: string) => actor.toLowerCase() === login.toLowerCase()
  const events = (i.events ?? [])
    .filter((e) => !own(e.actor) && e.text.trim())
    .map((e) => ({
      ...e,
      id: e.id || e.url || e.actor + e.at,
    }))
  return [...(i.conversations ?? []), ...events].sort((a, b) => b.at.localeCompare(a.at))
}
export function stateOf(c: Conversation, m: Meta, login: string) {
  if (c.resolved) return 'Resolved'
  if (c.outdated) return 'Outdated'
  if (m.addressed?.[c.id] === (c.revision || c.at)) return 'Addressed'
  if (c.reply?.actor.toLowerCase() === login.toLowerCase()) return 'Replied'
  if (c.decision === 'APPROVED' || c.decision === 'DISMISSED') return 'Decision'
  return c.path ? 'Unresolved' : c.decision ? 'Review' : 'Discussion'
}
export function health(i: Item, m: Meta = {}) {
  const status = assess(i, m)
  const signals = status.signals.filter((s) => !s.startsWith('Personal priority'))
  if (i.merge === 'BLOCKED') signals.push('Merge blocked')
  if (i.ci === 'CANCELLED') signals.push('Checks cancelled')
  const rabbit = i.events?.find(
    (e) =>
      /^coderabbitai(\[bot\])?$/i.test(e.actor) &&
      /review(s)? (paused|resumed)|review (was )?completed/i.test(e.text),
  )
  if (rabbit && /reviews? paused/i.test(rabbit.text)) signals.push('Pause reported')
  const unknown =
    [i.ci, i.review, i.merge, i.threads].some((v) => v == null || v === 'UNKNOWN') || i.partialThreads
  const group = signals.length
    ? 'Attention'
    : i.state === 'DRAFT'
      ? 'Draft'
      : status.owner === 'AUTOMATION' || status.owner === 'MAINTAINER'
        ? 'Waiting'
        : unknown
          ? 'Incomplete'
          : i.review === 'APPROVED'
            ? 'Approved'
            : 'Other'
  const next =
    status.owner === 'USER'
      ? status.next
      : i.merge === 'BLOCKED'
        ? 'Inspect branch rules and merge requirements on GitHub.'
        : i.ci === 'CANCELLED'
          ? 'Check why the workflow was cancelled.'
          : signals.length
            ? 'Check the latest CodeRabbit message before requesting a review.'
            : status.next
  return { group, signals, next, score: status.score }
}
export function followUp(i: Item, p: Prefs, now = Date.now(), login = i.author) {
  const m = p.meta?.[i.id] ?? {},
    interval = p.intervals?.[i.repo] ?? 7
  const recent = m.followLog?.[0]
  const latest = Math.max(
    0,
    ...[i.updated, ...(i.events ?? []).map((e) => e.at), ...(i.conversations ?? []).map((c) => c.at)]
      .map((v) => Date.parse(v))
      .filter(Number.isFinite),
  )
  const activity = new Date(latest).toISOString()
  const next = Math.max(latest, recent ? Date.parse(recent) : 0) + interval * days
  const reply =
    recent &&
    [...(i.events ?? []), ...(i.conversations ?? [])]
      .filter((e) => Date.parse(e.at) > Date.parse(recent))
      .sort((a, b) => b.at.localeCompare(a.at))[0]
  const plan = (group: string, reason: string, at = next) => ({ group, reason, at, activity, reply })
  if (m.due)
    return plan(Date.parse(m.due) <= now ? 'Due' : 'Scheduled', 'Private reminder', Date.parse(m.due))
  if (['Completed', 'Not pursuing'].includes(m.stage ?? '') || !latest || !active(i) || i.state === 'DRAFT')
    return plan('Inactive', 'No automatic follow-up')
  if (asleep(m)) return plan('Muted', 'Snoozed in your inbox', Date.parse(m.snooze!))
  if (archived(i, m)) return plan('Muted', 'Archived in your inbox')
  if (m.dismissedAt === activity) return plan('Muted', 'Hidden until new activity')

  if (reply && (reply.reply?.actor ?? reply.actor).toLowerCase() !== login?.toLowerCase())
    return plan(
      'Response',
      'New activity from ' + (reply.reply?.actor ?? reply.actor) + ' since your follow-up',
      Date.parse(reply.at),
    )
  if (health(i, m).group === 'Attention' || i.ci === 'PENDING' || i.review === 'APPROVED')
    return plan('Inactive', 'Review current signals first')
  if (next > now) return plan('Later', 'Wait for the repository interval')
  return plan(
    'Due',
    i.type === 'issue'
      ? 'Check the issue discussion'
      : i.review === 'REVIEW_REQUIRED'
        ? 'Review still requested'
        : 'Check the latest discussion',
  )
}
