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
      journey: 'GSoC',
    }
    expect(readPrefs(JSON.stringify(stored))).toEqual({ theme: 'dark' })
  })
  it('leaves out only the note that is not text', () => {
    const stored = {
      meta: {
        'repo:octo/app': { note: {}, pin: true },
        'repo:octo/docs': { note: 'Ask about the tests', due: 7, followLog: ['2026-12-18'] },
      },
    }
    expect(readPrefs(JSON.stringify(stored))).toEqual({
      meta: {
        'repo:octo/app': { pin: true },
        'repo:octo/docs': { note: 'Ask about the tests', followLog: ['2026-12-18'] },
      },
    })
  })
  it('leaves out only the organizations and dates of a program that are not complete', () => {
    const org = { name: 'octo', repos: '', stage: 'Exploring', status: 'Candidate', fit: 'TypeScript' }
    const stored = {
      journey: {
        programs: [
          {
            name: 'GSoC',
            orgs: [{}, org, { ...org, repos: undefined }, { ...org, ideas: {} }],
            dates: [[], ['2027-01-01'], ['2027-01-01', 'Start']],
          },
        ],
        active: 0,
        bio: 'Hello',
        featured: 'octo/app',
      },
    }
    expect(readPrefs(JSON.stringify(stored))).toEqual({
      journey: {
        programs: [{ name: 'GSoC', orgs: [org], dates: [['2027-01-01', 'Start']] }],
        active: 0,
        bio: 'Hello',
      },
    })
  })
  it('does not keep the number of a program that may be another one now', () => {
    const [a, b] = ['A', 'B'].map((name) => ({ name, orgs: [], dates: [] }))
    const read = (journey: unknown) => readPrefs(JSON.stringify({ journey })).journey
    expect(read({ programs: [a, b], active: 1 })).toEqual({ programs: [a, b], active: 1 })
    expect(read({ programs: [null, a, b], active: 1 })).toEqual({ programs: [a, b] })
    expect(read({ programs: [a, b], active: 2 })).toEqual({ programs: [a, b] })
    expect(read({ programs: [], active: 0 })).toEqual({})
    expect(read({ active: 1 })).toEqual({})
    expect(read({ programs: null, active: 0 })).toEqual({})
  })
  it('keeps the valid entries of a list', () => {
    const [idea] = seed(Date.parse('2026-12-18T12:00:00Z'))
    const stored = { follow: ['octo/app', 7], ideas: [idea, { ...idea, labels: {} }] }
    expect(readPrefs(JSON.stringify(stored))).toEqual({ follow: ['octo/app'], ideas: [idea] })
  })
  it('leaves out a saved item with a damaged event or conversation, and keeps the others', () => {
    const [item] = seed(Date.parse('2026-12-18T12:00:00Z'))
    const message = { actor: 'sam', at: item.updated, text: 'Looks good', url: '' }
    const thread = { ...message, id: 'c1', line: null, reply: { actor: 'sam', text: 'Done', url: '' } }
    const valid = { ...item, events: [message], conversations: [thread] }
    const damaged = [
      { ...valid, events: [{}] },
      { ...valid, events: [{ ...message, text: 7 }] },
      { ...valid, conversations: [message] },
      { ...valid, conversations: [{ ...thread, reply: { actor: 'sam' } }] },
      { ...valid, number: undefined },
      { ...valid, number: '7' },
    ]
    expect(readPrefs(JSON.stringify({ saved: [...damaged, valid] }))).toEqual({ saved: [valid] })
  })
  it('drops the null fields of a saved item', () => {
    const [item] = seed(Date.parse('2026-12-18T12:00:00Z'))
    const stored = { saved: [{ ...item, review: null, body: null, threads: null }] }
    const [read] = readPrefs(JSON.stringify(stored)).saved!
    expect(read).toMatchObject({ id: item.id })
    for (const field of ['review', 'body', 'threads']) expect(read).not.toHaveProperty(field)
  })
  it('leaves out a saved item with damaged threads or checks, and keeps the others', () => {
    const [item] = seed(Date.parse('2026-12-18T12:00:00Z'))
    const valid = { ...item, threads: 1, checks: [{ name: 'Tests', state: 'SUCCESS' }] }
    const damaged = [
      { ...valid, threads: { broken: true } },
      { ...valid, checks: [{ name: 'Tests', state: {} }] },
      { ...valid, checks: [{ name: {}, state: 'SUCCESS' }] },
    ]
    expect(readPrefs(JSON.stringify({ saved: [...damaged, valid] }))).toEqual({ saved: [valid] })
  })
  it('leaves out a reminder date that is not a date, and keeps the note', () => {
    const stored = { meta: { a: { note: 'Keep this', due: 'broken', beforeLog: { due: 'broken' } } } }
    expect(readPrefs(JSON.stringify(stored))).toEqual({ meta: { a: { note: 'Keep this' } } })
  })
  it('counts a goal as done only when done is true', () => {
    const goals = [
      { title: 'A', date: '', done: 'false' },
      { title: 'B', date: '', done: true },
    ]
    expect(readPrefs(JSON.stringify({ goals })).goals).toEqual([{ ...goals[0], done: false }, goals[1]])
  })
})
