const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function client(token, transport) {
  const budget = {}
  async function request(path, payload) {
    if (transport) return transport(path, payload)
    const headers = { Accept: 'application/vnd.github+json' }
    if (typeof window === 'undefined') headers['User-Agent'] = 'contriDeck'
    if (token) headers.Authorization = 'Bearer ' + token
    if (payload) headers['Content-Type'] = 'application/json'
    for (let attempt = 0; ; attempt++) {
      let response
      try {
        response = await fetch('https://api.github.com' + path, {
          method: payload ? 'POST' : 'GET',
          body: JSON.stringify(payload),
          headers,
          redirect: 'error',
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          signal: AbortSignal.timeout(15000),
        })
      } catch {
        if (attempt >= 2) throw new Error('GitHub is unreachable. Check the connection and retry.')
      }
      if (!response || (response.status >= 500 && attempt < 2)) {
        await response?.body?.cancel()
        await sleep(400 * 2 ** attempt + Math.random() * 250)
        continue
      }
      const get = (key) => response.headers.get(key)
      const resource = get('x-ratelimit-resource') || (payload ? 'graphql' : 'core')
      if (get('x-ratelimit-remaining') != null) {
        budget[resource] = {
          remaining: Number(get('x-ratelimit-remaining')),
          reset: Number(get('x-ratelimit-reset')),
        }
      }
      const body = await response.json().catch(() => null)
      if (
        response.status === 429 ||
        (response.status === 403 &&
          (get('retry-after') ||
            get('x-ratelimit-remaining') === '0' ||
            /rate limit/i.test(body?.message))) ||
        body?.errors?.some((e) => e.type === 'RATE_LIMITED')
      ) {
        const retryAt = Math.max(
          Date.now() + 1000 * Number(get('retry-after') || 60),
          get('x-ratelimit-remaining') === '0' ? budget[resource].reset * 1000 : 0,
        )
        throw Object.assign(
          new Error('GitHub rate limit reached. Retry after ' + new Date(retryAt).toISOString()),
          { retryAt },
        )
      }
      if (response.status === 401) throw new Error('GitHub authorization expired. Sign in again.')
      if (!response.ok || !body)
        throw Object.assign(new Error('GitHub request failed (' + response.status + ').'), {
          status: response.status,
        })
      return body
    }
  }
  return { request, budget }
}

function fromSearch(x, login) {
  const pr = x.pull_request
  const repo = x.repository_url?.match(/^https:\/\/api\.github\.com\/repos\/([\w.-]+\/[\w.-]+)$/)?.[1]
  if (!x.node_id || !repo || !Number.isSafeInteger(x.number))
    throw new Error('Unexpected GitHub search result.')
  return {
    id: x.node_id,
    repo,
    number: x.number,
    url: 'https://github.com/' + repo + (pr ? '/pull/' : '/issues/') + x.number,
    type: pr ? 'pr' : 'issue',
    title: x.title,
    body: x.body?.slice(0, 5000) ?? '',
    created: x.created_at,
    updated: x.updated_at,
    mergedAt: pr?.merged_at ?? undefined,
    state: pr?.merged_at
      ? 'MERGED'
      : x.state === 'open'
        ? x.draft
          ? 'DRAFT'
          : 'OPEN'
        : x.state === 'closed' && (!pr || pr.merged_at === null)
          ? 'CLOSED'
          : 'UNKNOWN',
    author: x.user?.login,
    assigneeCount: x.assignees?.length,
    commentCount: x.comments,
    assigned: !!login && x.assignees?.some((a) => a.login.toLowerCase() === login.toLowerCase()),
    labels: x.labels?.map((l) => l.name).filter(Boolean) ?? [],
    review: 'UNKNOWN',
    merge: 'UNKNOWN',
    ci: 'UNKNOWN',
  }
}

function searchPage(request, q, page, per_page = 100) {
  return request(
    '/search/issues?' + new URLSearchParams({ q, sort: 'updated', order: 'desc', per_page, page }),
  )
}

export async function discover({ query = '', token }) {
  if (typeof query !== 'string' || query.length > 240 || /\b(?:OR|NOT)\b|is:private|[\r\n]/.test(query))
    throw new Error('Use simple keywords or GitHub filters, up to 240 characters.')
  const { request } = client(token)
  const data = await searchPage(request, 'is:public is:issue is:open ' + query, 1, 30)
  if (data.incomplete_results) throw new Error('GitHub returned incomplete results. Narrow your search.')
  return data.items.filter((x) => !x.pull_request && x.state === 'open').map((x) => fromSearch(x))
}

// Descend through date ranges only if a single query exceeds GitHub's search ceiling.
async function searchWindow(ctx, q, lo = Date.UTC(2008, 0), hi = Date.now(), partition = false) {
  const iso = (t) => new Date(t).toISOString().slice(0, 19) + 'Z'
  const filter = !partition ? q : q + ' created:' + iso(lo) + '..' + iso(hi)
  for (let page = 1; page <= 10; page++) {
    if (--ctx.pages < 0) {
      ctx.warn.add('Search budget reached. Some contributions are missing.')
      return
    }
    const data = await searchPage(ctx.request, filter, page)
    if (data.total_count > 1000 && page === 1 && hi - lo >= 2000) {
      const mid = Math.floor((lo + hi) / 2000) * 1000
      await searchWindow(ctx, q, mid + 1000, hi, true)
      await searchWindow(ctx, q, lo, mid, true)
      return
    }
    if (data.incomplete_results || data.total_count > 1000)
      ctx.warn.add('GitHub returned incomplete results.')
    for (const node of data.items) {
      const item = fromSearch(node, ctx.login)
      ctx.fresh.set(item.id, item)
    }
    if (page * 100 >= data.total_count) return
  }
}

const commentFields = 'id author { login __typename } createdAt updatedAt body url'
const threadFields = `id path line isResolved isOutdated
  comments(first:1) { totalCount nodes { ${commentFields} } }
  latest:comments(last:1) { nodes { ${commentFields} } }`

const detailQuery = `
query($ids:[ID!]!) {
  nodes(ids:$ids) {
    ... on Issue {
      id url issueState:state updatedAt repository { isPrivate nameWithOwner primaryLanguage { name } }
      comments(last:10) { nodes { ${commentFields} } }
    }
    ... on PullRequest {
      id url state updatedAt repository { isPrivate nameWithOwner primaryLanguage { name } }
      comments(last:10) { nodes { ${commentFields} } }
      isDraft mergedAt reviewDecision mergeable mergeStateStatus headRefOid
      latestReviews(first:50) {
        pageInfo { hasNextPage }
        nodes { id state author { login __typename } submittedAt updatedAt body url commit { oid } }
      }
      reviewThreads(first:100) {
        pageInfo { hasNextPage endCursor }
        nodes { ${threadFields} }
      }
      commits(last:1) { nodes { commit { oid statusCheckRollup {
        id state contexts(first:100) {
          pageInfo { hasNextPage endCursor }
          nodes { ... on CheckRun { name conclusion status } ... on StatusContext { context state } }
        }
      } } } }
    }
  }
  rateLimit { cost remaining resetAt }
}`

function summarize(checks, statuses) {
  return [...checks, ...statuses].map((c) => ({
    name: c.name ?? c.context,
    state: (c.conclusion ?? c.status ?? c.state ?? 'UNKNOWN').toUpperCase(),
  }))
}

function ciState(checks, statuses, complete) {
  const all = [
    ...checks.map((c) => c.conclusion?.toUpperCase() ?? 'PENDING'),
    ...statuses.map((c) => c.state?.toUpperCase()),
  ]
  if (all.some((x) => ['FAILURE', 'ERROR', 'TIMED_OUT', 'ACTION_REQUIRED', 'STARTUP_FAILURE'].includes(x)))
    return 'FAILING'
  if (all.includes('CANCELLED')) return 'CANCELLED'
  if (all.some((x) => ['PENDING', 'EXPECTED'].includes(x))) return 'PENDING'
  if (!complete) return 'UNKNOWN'
  if (!all.length) return 'NO_CHECKS'
  return all.includes('SUCCESS') && all.every((x) => ['SUCCESS', 'SKIPPED', 'NEUTRAL'].includes(x))
    ? 'PASSING'
    : 'UNKNOWN'
}

function reviewState(reviews, sha, complete) {
  if (!complete || !sha) return 'UNKNOWN'
  const decisions = new Map()
  for (const r of reviews) {
    if (!r.author?.login || !['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(r.state)) continue
    decisions.set(r.author.login, r.commit?.oid === sha ? r.state : 'UNKNOWN')
  }
  const states = [...decisions.values()]
  if (states.includes('CHANGES_REQUESTED')) return 'CHANGES_REQUESTED'
  if (states.includes('APPROVED') && !states.includes('UNKNOWN')) return 'APPROVED'
  return reviews.some((r) => r.state === 'COMMENTED') ? 'COMMENTED' : 'UNKNOWN'
}

function preview(comment, limit) {
  let body = comment.body ?? ''
  // Strip generated controls before truncating so the review text survives.
  if (/^coderabbitai(\[bot\])?$/i.test(comment.author?.login ?? '')) {
    body = body
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<a\b[^>]*>\s*<picture\b[\s\S]*?<\/picture>\s*<\/a>/gi, '')
      .trim()
  }
  return body.length > limit ? body.slice(0, limit - 1) + '\u2026' : body
}

function events(reviews, comments = []) {
  return [...comments, ...reviews]
    .filter((x) => x && (x.createdAt || x.submittedAt))
    .map((x) => ({
      at: x.createdAt || x.submittedAt,
      id: x.id,
      revision: x.updatedAt || x.createdAt || x.submittedAt,
      bot: x.author?.__typename === 'Bot' || x.author?.type === 'Bot',
      decision: x.state,
      commit: x.commit?.oid,
      actor: x.author?.login || 'Deleted user',
      text: ((x.state ? x.state + ' - ' : '') + preview(x, 500)).slice(0, 530),
      url: x.url,
    }))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 12)
}

async function expand(ctx, id, connection, kind) {
  const nodes = [...connection.nodes]
  const field = kind === 'threads' ? 'reviewThreads' : 'contexts'
  const fragment =
    kind === 'threads'
      ? `PullRequest { reviewThreads(first:100,after:$cursor){ nodes { ${threadFields} }`
      : 'StatusCheckRollup { contexts(first:100,after:$cursor){ nodes { ... on CheckRun { name conclusion status } ... on StatusContext { context state } }'
  const query =
    'query($id:ID!,$cursor:String!){ node(id:$id){ ... on ' +
    fragment +
    ' pageInfo { hasNextPage endCursor } } } } }'
  let info = connection.pageInfo
  while (info.hasNextPage && nodes.length < 1000) {
    const response = await ctx.request('/graphql', { query, variables: { id, cursor: info.endCursor } })
    const data = response.data?.node?.[field]
    if (!data || response.errors?.length) break
    nodes.push(...data.nodes)
    info = data.pageInfo
  }
  if (info.hasNextPage) ctx.warn.add('Some large pull requests have incomplete details.')
  return { nodes, complete: !info.hasNextPage && !nodes.includes(null) }
}

async function graphqlDetails(ctx, items) {
  for (let offset = 0; offset < items.length; offset += 5) {
    const group = items.slice(offset, offset + 5)
    let response
    try {
      response = await ctx.request('/graphql', {
        query: detailQuery,
        variables: { ids: group.map((i) => i.id) },
      })
    } catch (error) {
      if (error.retryAt || group.length === 1) throw error
      // Isolate a failing node so one large PR does not drop details for the rest of the batch.
      for (const single of group) {
        try {
          await graphqlDetails(ctx, [single])
        } catch (singleErr) {
          if (singleErr.retryAt) throw singleErr
          ctx.warn.add('GitHub could not return all review or check details.')
        }
      }
      continue
    }
    if (response.errors?.length || !response.data?.nodes)
      ctx.warn.add('GitHub could not return all review or check details.')
    for (const [idx, node] of (response.data?.nodes ?? []).entries()) {
      const item = group[idx]
      if (!node && response.errors?.some((e) => e.type !== 'NOT_FOUND')) {
        ctx.warn.add('GitHub could not return all review or check details.')
        continue
      }
      if (!node || node.repository?.isPrivate !== false || node.id !== item.id) {
        ctx.fresh.delete(item.id)
        ctx.removed.add(item.id)
        ctx.warn.add('Some contributions are no longer accessible.')
        continue
      }
      item.language = node.repository.primaryLanguage?.name
      item.repo = node.repository.nameWithOwner
      item.url = node.url
      item.updated = node.updatedAt
      item.state = node.state === 'OPEN' && node.isDraft ? 'DRAFT' : (node.state ?? node.issueState)
      const reviews = node.latestReviews?.nodes?.filter(Boolean) ?? []
      item.events = events(reviews, node.comments?.nodes)
      if (item.type !== 'pr') continue
      item.mergedAt = node.mergedAt ?? undefined
      item.merge =
        node.mergeable === 'CONFLICTING'
          ? 'CONFLICTING'
          : node.mergeStateStatus === 'BLOCKED'
            ? 'BLOCKED'
            : (node.mergeable ?? 'UNKNOWN')
      item.review =
        node.reviewDecision ??
        reviewState(reviews, node.headRefOid, node.latestReviews?.pageInfo.hasNextPage === false)
      if (node.latestReviews?.pageInfo.hasNextPage)
        ctx.warn.add('Review previews include up to 50 reviewers.')
      if (node.reviewThreads) {
        const threads = await expand(ctx, item.id, node.reviewThreads, 'threads')
        if (['OPEN', 'DRAFT'].includes(item.state)) {
          const conversations = threads.nodes
            .filter((t) => t?.id && t.comments?.nodes?.[0])
            .map((t) => {
              const first = t.comments.nodes[0]
              const last = t.latest?.nodes?.[0] || first
              return {
                id: t.id,
                path: t.path,
                line: t.line,
                resolved: t.isResolved,
                outdated: t.isOutdated,
                actor: first.author?.login || 'Deleted user',
                bot: first.author?.__typename === 'Bot',
                text: preview(first, 1200),
                url: first.url,
                at: last.createdAt,
                revision: [first.updatedAt, last.updatedAt, last.createdAt].filter(Boolean).sort().at(-1),
                count: t.comments.totalCount,
                reply:
                  last.id !== first.id
                    ? {
                        actor: last.author?.login || 'Deleted user',
                        text: preview(last, 700),
                        url: last.url,
                      }
                    : undefined,
              }
            })
            .sort(
              (a, b) =>
                Number(a.resolved || a.outdated) - Number(b.resolved || b.outdated) ||
                b.at.localeCompare(a.at),
            )
          item.conversations = conversations.slice(0, 30)
          item.partialThreads =
            !threads.complete || conversations.length !== threads.nodes.length || conversations.length > 30
        }
        if (threads.complete)
          item.threads = threads.nodes.filter((t) => !t.isResolved && !t.isOutdated).length
      }
      const commit = node.commits?.nodes?.[0]?.commit
      if (!commit || commit.oid !== node.headRefOid) continue
      item.sha = commit.oid
      const rollup = commit.statusCheckRollup
      if (!rollup?.contexts) continue
      const contexts = await expand(ctx, rollup.id, rollup.contexts, 'checks')
      const checks = contexts.nodes.filter((x) => x && 'status' in x)
      const statuses = contexts.nodes.filter((x) => x?.state)
      item.checks = summarize(checks, statuses)
      item.ci = ciState(checks, statuses, contexts.complete)
    }
  }
}

// Anonymous requests share a small IP budget. Leave unavailable dimensions unknown.
async function publicDetails(ctx, items) {
  if (items.length > 6)
    ctx.warn.add('Public preview includes details for the six most recently updated open PRs.')
  for (const item of items.slice(0, 6)) {
    if (ctx.budget.core?.remaining < 5) {
      ctx.warn.add('Low GitHub API quota. Some PR details are missing.')
      break
    }
    const base = '/repos/' + item.repo
    const path = base + '/pulls/' + item.number
    try {
      const pr = await ctx.request(path)
      const sha = pr.head.sha
      item.merge =
        pr.mergeable === false
          ? 'CONFLICTING'
          : pr.mergeable_state === 'blocked'
            ? 'BLOCKED'
            : pr.mergeable === true
              ? 'MERGEABLE'
              : 'UNKNOWN'
      const reviews = (await ctx.request(path + '/reviews?per_page=100')).map((r) => ({
        id: r.node_id,
        state: r.state,
        commit: { oid: r.commit_id },
        submittedAt: r.submitted_at,
        author: r.user,
        body: r.body,
        url: r.html_url,
      }))
      item.review = reviewState(reviews, sha, reviews.length < 100)
      item.events = events(reviews)
      const ref = base + '/commits/' + encodeURIComponent(sha)
      const checks = await ctx.request(ref + '/check-runs?per_page=100')
      const statuses = await ctx.request(ref + '/status?per_page=100')
      item.sha = sha
      item.checks = summarize(checks.check_runs, statuses.statuses)
      item.ci = ciState(
        checks.check_runs,
        statuses.statuses,
        checks.total_count === checks.check_runs.length && statuses.total_count === statuses.statuses.length,
      )
    } catch (error) {
      if (error.retryAt) {
        ctx.warn.add(
          'GitHub rate limit reached during detail import. Retry after ' +
            new Date(error.retryAt).toISOString(),
        )
        break
      }
      ctx.warn.add('Some public PR details are unavailable.')
    }
  }
}

export async function syncGithub({ login, token, transport, since, items = [] }) {
  if (typeof login !== 'string' || !/^[a-z\d][a-z\d-]{0,38}$/i.test(login))
    throw new Error('Enter a valid GitHub username.')
  const ctx = {
    ...client(token, transport),
    login,
    pages: token || transport ? 25 : 8,
    fresh: new Map(),
    removed: new Set(),
    warn: new Set(),
  }
  const previous = new Map(items.map((i) => [i.id, i]))
  const overlap =
    since && items.length
      ? ' updated:>=' + new Date(new Date(since).getTime() - 600000).toISOString().slice(0, 19) + 'Z'
      : ''
  if (!token && !transport) await ctx.request('/users/' + login)
  const queries = [
    'is:open is:pr author:',
    'is:open is:issue author:',
    'is:open is:issue assignee:',
    'is:closed author:',
  ]
  for (const q of queries) {
    await searchWindow(ctx, 'is:public ' + q + login + (q.startsWith('is:closed') ? overlap : ''))
  }
  if (!ctx.warn.size) {
    for (const [id, item] of previous) {
      if (!ctx.fresh.has(id) && (!overlap || ['OPEN', 'DRAFT'].includes(item.state))) previous.delete(id)
    }
  }
  const current = Array.from(ctx.fresh.values())
  const needDetails = []
  for (const item of current) {
    const cached = previous.get(item.id)
    if (
      cached &&
      cached.updated === item.updated &&
      ['MERGED', 'CLOSED'].includes(item.state) &&
      Array.isArray(cached.events)
    ) {
      ctx.fresh.set(item.id, cached)
    } else {
      needDetails.push(item)
    }
  }
  if (token || transport) {
    // Keep public search results when a detail batch is unavailable.
    try {
      if (needDetails.length) await graphqlDetails(ctx, needDetails)
    } catch (error) {
      if (error.retryAt) throw error
      ctx.warn.add(
        'Some GitHub review and check details are unavailable. Open the contribution for source evidence.',
      )
    }
  } else
    await publicDetails(
      ctx,
      needDetails.filter((i) => i.type === 'pr' && ['OPEN', 'DRAFT'].includes(i.state)),
    )
  for (const id of ctx.removed) previous.delete(id)
  for (const [id, item] of ctx.fresh) previous.set(id, item)
  return {
    items: Array.from(previous.values()).sort((a, b) => b.updated.localeCompare(a.updated)),
    warning: Array.from(ctx.warn).join(' ') || undefined,
    budget: ctx.budget,
  }
}
