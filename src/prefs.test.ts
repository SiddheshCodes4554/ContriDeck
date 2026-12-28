import { describe, expect, it } from 'vitest'
import { seed } from './demo'
import { readPrefs } from './prefs'

describe('saved preferences', () => {
  it('keeps valid preferences as they are', () => {
    const [idea, saved] = seed(Date.parse('2026-12-18T12:00:00Z'))
    const prefs = {
      intervals: { 'octo/app': 7 },
      theme: 'dark',
      meta: { [idea.id]: { note: 'Ask about the tests', pin: true } },
      follow: ['octo/app'],
      organizationWatchlist: ['octo'],
      views: [{ name: 'Mine', url: '/demo/pulls' }],
      saved: [saved],
      goals: [{ title: 'First pull request', date: '2027-01-01', done: false }],
      journey: {
        programs: [{ name: 'GSoC', orgs: [], dates: [['Start', '2027-01-01']] }],
        active: 0,
      },
      layout: 'List',
      shortcuts: false,
      goal: 'Learn',
      collapsed: true,
      ideas: [idea],
      columns: ['Repository'],
      addedLater: 1,
    }
    expect(readPrefs(JSON.stringify(prefs))).toEqual(prefs)
  })
  it.each([null, '', '{', 'null', '[]', '[{"theme":"dark"}]', '"dark"', '7', 'true'])(
    'uses the defaults for %j',
    (text) => expect(readPrefs(text)).toEqual({}),
  )
  it('leaves out only the preferences that are not valid', () => {
    const stored = {
      theme: 'dark',
      follow: 'octo/app',
      meta: { a: null },
      ideas: [{}],
      views: [null],
      journey: { programs: [{}] },
    }
    expect(readPrefs(JSON.stringify(stored))).toEqual({ theme: 'dark' })
  })
})
