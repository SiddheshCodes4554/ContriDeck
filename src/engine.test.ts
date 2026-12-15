import { expect, it } from 'vitest'
import { assess, archived, asleep, outcomes } from './engine'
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
