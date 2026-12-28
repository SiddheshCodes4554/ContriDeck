import { afterEach, expect, it, vi } from 'vitest'
import { ago, assess, archived, asleep, outcomes } from './engine'
import type { Item } from './types'
const i: Item = {
  id: '1',
  type: 'pr',
  state: 'OPEN',
  repo: 'o/r',
  number: 1,
  title: 'test',
  url: '',
  created: '2026-01-01',
  updated: '2026-01-02',
}
it('unknown is not success or a blocker', () => expect(assess(i).owner).toBe('UNKNOWN'))
it('approval does not resolve pending automation', () =>
  expect(assess({ ...i, review: 'APPROVED', ci: 'PENDING' }).owner).toBe('AUTOMATION'))
it('combines distinct blockers', () =>
  expect(
    assess({ ...i, review: 'CHANGES_REQUESTED', merge: 'CONFLICTING', ci: 'FAILING' }).signals,
  ).toHaveLength(3))
it('ignores historical failures after merge', () =>
  expect(assess({ ...i, state: 'MERGED', ci: 'FAILING' }).owner).toBe('NONE'))
it('allows a personal deadline on closed items', () =>
  expect(assess({ ...i, state: 'CLOSED' }, { due: i.created }).reason).toBe('Follow-up due'))
it('respects personal priority', () =>
  expect(assess({ ...i, threads: 2 }, { priority: 'Low' }).priority).toBe('Low'))
it('restores updated work', () => expect(archived(i, { archive: i.created })).toBe(false))
it('snooze expires', () => expect(asleep({ snooze: i.created })).toBe(false))
it('excludes open and unknown from merge rate', () =>
  expect(
    outcomes([
      i,
      { ...i, state: 'MERGED', mergedAt: i.updated },
      { ...i, state: 'CLOSED' },
      { ...i, state: 'UNKNOWN' },
    ]),
  ).toMatchObject({ terminal: 2, median: 1, rate: 50 }))
it('empty denominators are unavailable', () => expect(outcomes([i]).rate).toBeNull())
afterEach(() => vi.useRealTimers())
it.each([
  ['2026-01-10T12:00:00Z', 'now'],
  ['2026-01-10T11:59:01Z', 'now'],
  ['2026-01-10T11:59:00Z', '1m'],
  ['2026-01-10T11:00:00Z', '1h'],
  ['2026-01-09T12:00:01Z', '23h'],
  ['2026-01-09T12:00:00Z', '1d'],
  ['2025-01-10T12:00:00Z', '365d'],
  // A clock that is a little behind GitHub's.
  ['2026-01-10T13:00:00Z', 'now'],
  ['2026-01-10T13:00:01Z', 'unknown'],
  ['2099-01-01T00:00:00Z', 'unknown'],
  ['', 'unknown'],
  ['yesterday', 'unknown'],
  ['2026-13-45T00:00:00Z', 'unknown'],
  [undefined as unknown as string, 'unknown'],
  [null as unknown as string, 'unknown'],
])('shows %s as %s', (time, shown) => {
  vi.useFakeTimers({ now: Date.parse('2026-01-10T12:00:00Z') })
  expect(ago(time)).toBe(shown)
})
