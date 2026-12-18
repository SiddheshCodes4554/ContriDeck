import { describe, expect, it } from 'vitest'
import { seed } from './demo'
import { days } from './engine'
import { feedback, health, followUp, stateOf } from './prSignals'
const now = Date.parse('2026-12-18T12:00:00Z')
const items = seed(now)
const pr = items[8]
const stamp = (d: number) => new Date(now - d * days).toISOString()
describe('PR health', () => {
  it('reports simultaneous blockers with the highest priority first', () => {
    const h = health({ ...items[0], merge: 'CONFLICTING', ci: 'FAILING', threads: 2 })
    expect(h.signals).toEqual(['Changes requested', 'CI failing', 'Merge conflict', 'Unresolved threads'])
    expect(h.next).toMatch(/latest review/)
  })
  it('keeps unknown data distinct from approval', () => {
    expect(health({ ...items[10], threads: undefined }).group).toBe('Incomplete')
    expect(
      health({
        ...pr,
        events: [{ actor: 'coderabbitai[bot]', at: stamp(1), url: '', text: '## Reviews paused' }],
      }).signals,
    ).toContain('Pause reported')
  })
  it('reopens private acknowledgements on a newer revision and respects GitHub resolution', () => {
    const c = items[4].conversations![0]
    const m = { addressed: { [c.id]: c.revision || c.at } }
    expect(stateOf(c, m, 'alex')).toBe('Addressed')
    expect(stateOf({ ...c, revision: stamp(0) }, m, 'alex')).toBe('Unresolved')
    expect(stateOf({ ...c, resolved: true }, m, 'alex')).toBe('Resolved')
    expect(stateOf({ ...c, reply: { actor: 'Alex', url: '', text: 'Done' } }, {}, 'alex')).toBe('Replied')
    expect(feedback(pr, 'Sam')).toHaveLength(0)
  })
})
describe('follow-ups', () => {
  it('uses repository intervals and suppresses blocked, closed or draft work', () => {
    expect(followUp(pr, {}, now).group).toBe('Due')
    expect(followUp(pr, { intervals: { [pr.repo]: 14 } }, now).group).toBe('Later')
    for (const i of [items[1], items[4], items[21], { ...pr, state: 'DRAFT' as const }])
      expect(followUp(i, {}, now).group).toBe('Inactive')
  })
  it('respects explicit reminders, dismissals and logged activity', () => {
    const muted = { meta: { [pr.id]: { dismissedAt: followUp(pr, {}, now).activity } } }
    expect(followUp(pr, muted, now).group).toBe('Muted')
    expect(followUp({ ...pr, updated: stamp(1) }, muted, now).group).toBe('Later')
    expect(followUp(pr, { meta: { [pr.id]: { due: stamp(-1) } } }, now).group).toBe('Scheduled')
    const prefs = { meta: { [pr.id]: { followLog: [stamp(3)] } } }
    expect(followUp(pr, prefs, now).group).toBe('Later')
    const updated = { ...pr, events: [{ actor: 'Sam', at: stamp(1), url: '', text: 'Fixed?' }] }
    expect(followUp(updated, prefs, now, 'alex').group).toBe('Response')
    expect(followUp(updated, prefs, now, 'sam').group).toBe('Later')
  })
})
