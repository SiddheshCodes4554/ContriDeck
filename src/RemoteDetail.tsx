import Markdown from './Markdown'
import { useEffect, useState } from 'react'
import type { Item } from './types'
type Entry = {
  filename?: string
  status?: string
  additions?: number
  deletions?: number
  patch?: string
  sha?: string
  commit?: { message?: string; author?: { name?: string } }
  html_url?: string
  user?: { login?: string }
  body?: string
  created_at?: string
  path?: string
  line?: number
}
export default function RemoteDetail({ item, tab }: { item: Item; tab: string }) {
  const [rows, set] = useState<Entry[]>([]),
    [busy, loading] = useState(true),
    [error, fail] = useState(false),
    [page, next] = useState(1),
    [more, remaining] = useState(false)
  useEffect(() => {
    const ctrl = new AbortController()
    async function load() {
      loading(true)
      fail(false)
      const section = tab === 'Conversation' ? 'issues' : 'pulls',
        method = tab === 'Conversation' || tab === 'Inline feedback' ? 'comments' : tab.toLowerCase()
      try {
        const r = await fetch(
          'https://api.github.com/repos/' +
            item.repo +
            '/' +
            section +
            '/' +
            item.number +
            '/' +
            method +
            '?per_page=25&page=' +
            page,
          {
            signal: AbortSignal.any([ctrl.signal, AbortSignal.timeout(15000)]),
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
          },
        )
        if (!r.ok) throw Error()
        const data: Entry[] = await r.json()
        if (ctrl.signal.aborted) return
        set(data)
        remaining(r.headers.get('Link')?.includes('rel="next"') ?? data.length === 25)
      } catch {
        if (!ctrl.signal.aborted) fail(true)
      } finally {
        if (!ctrl.signal.aborted) loading(false)
      }
    }
    void load()
    return () => ctrl.abort()
  }, [page, item.repo, item.number, tab])
  if (busy) return <p role="status">Loading public GitHub data…</p>
  if (error) return <p>Public API unavailable or rate limited. Check the source on GitHub.</p>
  return (
    <div>
      <small>Live public data · Page {page} · GitHub may truncate large results.</small>
      {!rows.length && <p>No entries returned.</p>}
      {rows.map((r, k) => (
        <article key={page + ':' + k}>
          {r.filename ? (
            <details>
              <summary>
                {r.filename} · {r.status} · +{r.additions} −{r.deletions}
              </summary>
              <pre className="cd-body">
                {r.patch?.slice(0, 12000) || 'No text patch available.'}
                {r.patch && r.patch.length > 12000 ? '\n… Preview truncated' : ''}
              </pre>
            </details>
          ) : (
            <>
              <header className="commentHead">
                <strong>{r.user?.login || r.commit?.author?.name || 'GitHub user'}</strong>
                {r.sha && <code>{r.sha.slice(0, 8)}</code>}
                {r.created_at && (
                  <time dateTime={r.created_at}>{new Date(r.created_at).toLocaleString()}</time>
                )}
                {r.html_url?.startsWith('https://github.com/') && (
                  <a href={r.html_url} target="_blank" rel="noreferrer">
                    View on GitHub ↗
                  </a>
                )}
              </header>
              {r.path && (
                <code>
                  {r.path}
                  {r.line ? ':' + r.line : ''}
                </code>
              )}
              {r.commit ? <p>{r.commit.message}</p> : <Markdown body={r.body ?? ''} repo={item.repo} />}
            </>
          )}
        </article>
      ))}
      <div className="row">
        {page > 1 && (
          <button className="btn" onClick={() => next(page - 1)}>
            Previous
          </button>
        )}
        {more && (
          <button className="btn" onClick={() => next(page + 1)}>
            Next page
          </button>
        )}
      </div>
    </div>
  )
}
