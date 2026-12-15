import { seed } from '../../demo'
import type { Item } from '../../types'

const baseEpoch = Date.UTC(2026, 11, 16, 2, 0, 0)
const allSeed = seed(baseEpoch)

export const anchorItem = allSeed[0]

// Six real seed items covering every major contributor state:
// demo0: vercel/next.js #72841 (Changes requested)
// demo1: facebook/react #31502 (CI failing)
// demo2: microsoft/vscode #23194 (Merge conflict)
// demo3: tailwindlabs/tailwindcss #15948 (Assigned issue)
// demo5: supabase/supabase #31967 (Awaiting review)
// demo21: nodejs/node #56146 (Merged)
const storyIndices = [0, 1, 2, 3, 5, 21]

export function getInitialStoryItems(): Item[] {
  return storyIndices.map((idx) => {
    const item = allSeed[idx]
    return {
      ...item,
      events: item.events ? item.events.map((e) => ({ ...e })) : [],
    }
  })
}

export const allAnalyticsSamples = allSeed.slice(0, 28)

export const heroStageModules = [
  {
    id: 'inbox',
    label: 'Action Inbox',
    tone: 'cobalt',
    count: '3 needing reply',
    route: '/demo/inbox',
    item: allSeed[0],
    note: 'Separates requested changes and failing CI from PRs waiting on maintainers.',
  },
  {
    id: 'ci',
    label: 'Failing Checks',
    tone: 'coral',
    count: '1 job red',
    route: '/demo/overview?item=demo1',
    item: allSeed[1],
    note: 'Flags failing test jobs immediately so reviewers are not kept waiting.',
  },
  {
    id: 'conflicts',
    label: 'Merge Conflicts',
    tone: 'pink',
    count: '1 rebase needed',
    route: '/demo/overview?item=demo2',
    item: allSeed[2],
    note: 'Detects when upstream moved in the same file before merge queue fails.',
  },
  {
    id: 'assigned',
    label: 'Assigned Issues',
    tone: 'gold',
    count: '1 active issue',
    route: '/demo/issues',
    item: allSeed[3],
    note: 'Keeps assigned issues visible alongside your open pull requests.',
  },
  {
    id: 'waiting',
    label: 'Waiting Review',
    tone: 'plum',
    count: 'Low priority',
    route: '/demo/pull-requests',
    item: allSeed[5],
    note: 'Holds PRs waiting on maintainers out of your immediate daily queue.',
  },
  {
    id: 'merged',
    label: 'Merged History',
    tone: 'emerald',
    count: 'Landed in main',
    route: '/demo/analytics',
    item: allSeed[21],
    note: 'Feeds real merge rates and time-to-merge across every repository.',
  },
] as const

export const sampleDiscoveryIssues = [
  {
    id: 'disc-1',
    repo: 'vitejs/vite',
    num: 1884,
    title: 'Support custom CSS asset hash length in library mode',
    lang: 'TypeScript',
    label: 'good first issue',
    unassigned: true,
  },
  {
    id: 'disc-2',
    repo: 'zulip/zulip',
    num: 3102,
    title: 'Add keyboard navigation between unread topic groups',
    lang: 'TypeScript',
    label: 'help wanted',
    unassigned: true,
  },
  {
    id: 'disc-3',
    repo: 'python/cpython',
    num: 11890,
    title: 'Clarify TypeError message when csv.DictReader gets non-iterable',
    lang: 'Python',
    label: 'good first issue',
    unassigned: false,
  },
] as const
