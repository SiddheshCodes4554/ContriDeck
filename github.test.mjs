import { test } from 'node:test'
import assert from 'node:assert/strict'
import { syncGithub, discover } from './github.mjs'

const issue = {
  node_id: 'issue',
  state: 'open',
  title: 'Example',
  number: 42,
  labels: [{ name: 'bug' }],
  assignees: [{ login: 'alex' }],
  repository_url: 'https://api.github.com/repos/acme/test',
  updated_at: '2026-11-11T09:00:00Z',
}
const pr = { ...issue, node_id: 'pr', number: 43, pull_request: { merged_at: null } }
const page = (items) => ({ total_count: items.length, items })
const mock = (t, handler) =>
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(new URL(url).origin, 'https://api.github.com')
    const out = handler(new URL(url).searchParams, opts, new URL(url).pathname)
    return out instanceof Response ? out : Response.json(out)
  })

test('anonymous sync deduplicates assignments and handles stale approvals and checks', async (t) => {
  const queries = []
  mock(t, (params, opts, path) => {
    assert.equal(opts.headers.Authorization, undefined)
    if (path.includes('search')) {
      const q = params.get('q')
      queries.push(q)
      return page(q.includes('is:pr') ? [pr] : q.includes('is:issue') ? [issue] : [])
    }
    if (path.endsWith('/reviews')) return [{ user: { login: 'jo' }, state: 'APPROVED', commit_id: 'old' }]
    if (path.endsWith('/check-runs'))
      return { total_count: 1, check_runs: [{ name: 'test', conclusion: 'failure' }] }
    if (path.endsWith('/status')) return { total_count: 0, statuses: [] }
    return { head: { sha: 'current' }, mergeable: null }
  })
  const options = {
    login: 'Alex',
    since: '2026-12-01T00:00:00Z',
    items: [{ id: 'old', state: 'CLOSED', updated: '2026-01-01' }],
  }
  const data = await syncGithub(options)
  assert.equal(data.items.length, 3)
  assert.ok(queries.at(-1).includes('updated:>=2026-11-30T23:50:00Z'))
  const result = data.items.find((i) => i.id === 'pr')
  assert.equal(result.ci, 'FAILING')
  assert.equal(result.review, 'UNKNOWN')
  assert.equal(result.merge, 'UNKNOWN')
  assert.equal(data.items.find((i) => i.id === 'issue').assigned, true)
  assert.deepEqual((await syncGithub({ ...options, items: data.items })).items, data.items)
})

test('authenticated sync follows thread/check cursors and filters outdated findings', async (t) => {
  const conn = (nodes, hasNextPage = false) => ({ nodes, pageInfo: { hasNextPage, endCursor: 'cursor' } })
  mock(t, (params, opts, path) => {
    assert.equal(opts.headers.Authorization, 'Bearer test')
    if (path.includes('search')) return page(params.get('q').includes('is:pr') ? [pr] : [])
    const { variables } = JSON.parse(opts.body)
    if (variables.id === 'pr')
      return { data: { node: { reviewThreads: conn([{ isOutdated: true }, { isResolved: true }]) } } }
    if (variables.id === 'roll')
      return { data: { node: { contexts: conn([{ context: 'external', state: 'FAILURE' }]) } } }
    return {
      data: {
        nodes: [
          {
            id: 'pr',
            repository: { nameWithOwner: 'acme/test', isPrivate: false },
            state: 'OPEN',
            reviewDecision: 'CHANGES_REQUESTED',
            comments: conn([
              {
                createdAt: '2026-12-03T00:00:00Z',
                author: { login: 'coderabbitai' },
                body:
                  '<!-- generated --><a href="x"><picture>' +
                  'x'.repeat(800) +
                  '</picture></a> > ## Reviews paused',
              },
            ]),
            reviewThreads: conn(
              [
                {
                  id: 'thread',
                  path: 'a.ts',
                  line: 5,
                  comments: {
                    totalCount: 2,
                    nodes: [
                      {
                        id: 'c',
                        author: { login: 'bot', __typename: 'Bot' },
                        body: 'Check',
                        createdAt: '2026-12-03T00:00:00Z',
                      },
                    ],
                  },
                  latest: {
                    nodes: [
                      {
                        id: 'd',
                        author: { login: 'alex' },
                        createdAt: '2026-12-04T00:00:00Z',
                        body: 'fixed',
                      },
                    ],
                  },
                  isOutdated: false,
                  isResolved: false,
                },
              ],
              true,
            ),
            headRefOid: 'sha',
            commits: {
              nodes: [
                {
                  commit: {
                    oid: 'sha',
                    statusCheckRollup: {
                      id: 'roll',
                      contexts: conn([{ name: 'build', status: 'COMPLETED', conclusion: 'SUCCESS' }], true),
                    },
                  },
                },
              ],
            },
          },
        ],
      },
    }
  })
  const {
    items: [item],
  } = await syncGithub({ login: 'alex', token: 'test' })
  assert.equal(item.review, 'CHANGES_REQUESTED')
  assert.equal(item.events[0].text, '> ## Reviews paused')
  assert.equal(item.threads, 1)
  assert.equal(item.conversations[0].reply.actor, 'alex')
  assert.equal(item.conversations[0].bot, true)
  assert.equal(item.conversations[0].line, 5)
  assert.equal(item.ci, 'FAILING')
  assert.equal(item.checks.length, 2)
})

test('rate limits stop further calls and report retry time', async (t) => {
  const request = mock(t, () => Response.json({}, { status: 429, headers: { 'retry-after': '90' } }))
  const now = Date.now()
  await assert.rejects(syncGithub({ login: 'Alex' }), (e) => e.retryAt >= now + 90000)
  assert.equal(request.mock.callCount(), 1)
})

test('discovery excludes closed items and PRs', async (t) => {
  mock(t, () => page([issue, pr, { ...issue, state: 'closed' }]))
  const data = await discover({ query: 'language:rust' })
  assert.equal(data.length, 1)
  assert.equal(data[0].url, 'https://github.com/acme/test/issues/42')
})

test('invalid names cannot inject search qualifiers', async () => {
  await assert.rejects(syncGithub({ login: 'alex OR author:foo' }), /username/)
})

test('search partitions large histories and paginates each window', async (t) => {
  let partitions = 0
  mock(t, (params) => {
    const q = params.get('q') ?? ''
    if (!q.includes('is:closed')) return page([])
    if (!q.includes('created:')) return { total_count: 1001, items: [] }
    partitions++
    const second = params.get('page') === '2'
    const node_id = 'closed-' + partitions
    return {
      total_count: 101,
      items: [{ ...pr, node_id, state: 'closed', pull_request: { merged_at: second ? null : '2026-01-01' } }],
    }
  })
  const data = await syncGithub({ login: 'Alex' })
  assert.equal(partitions, 4)
  assert.equal(data.items.filter((i) => i.state === 'MERGED').length, 2)
  assert.equal(data.items.filter((i) => i.state === 'CLOSED').length, 2)
})

test('partial searches retain prior records and warn', async (t) => {
  mock(t, () => ({ ...page([]), incomplete_results: true }))
  const data = await syncGithub({ login: 'Alex', items: [{ id: 'old', state: 'OPEN' }] })
  assert.match(data.warning, /incomplete/)
  assert.equal(data.items.length, 1)
})
