import { days } from './engine'
import type { Item } from './types'
const stamp = (d: number, start: number) => new Date(start - days * d).toISOString()
const repos = [
  'vercel/next.js',
  'facebook/react',
  'microsoft/vscode',
  'tailwindlabs/tailwindcss',
  'vitejs/vite',
  'supabase/supabase',
  'nodejs/node',
  'denoland/deno',
]
const titles = [
  'Fix cache invalidation for dynamic routes',
  'Handle hydration mismatch in nested boundaries',
  'Restore focus after closing the command palette',
  'Respect custom spacing in container queries',
  'Preserve query parameters during hot reload',
  'Update local development guide',
  'Improve error reporting for invalid paths',
  'Normalize paths in workspace imports',
  'Add keyboard navigation to the file tree',
  'Prevent duplicate requests on reconnect',
  'Document environment variable resolution',
  'Reduce layout shifts in the editor',
  'Add regression coverage for path aliases',
  'Allow overriding the default timeout',
  'Fix missing types in generated exports',
  'Improve contrast for disabled controls',
]
export function seed(start = Date.now()): Item[] {
  return Array.from({ length: 64 }, (_, k) => {
    const repo = repos[(k + (k > 7 ? Math.floor(k / 16) : 0)) % 8],
      number = [72841, 31502, 23194, 15948, 18945, 31967, 56328, 26213][k % 8] - Math.floor(k / 8) * 91
    const type = k === 3 || (k > 12 && k < 21) || k > 55 ? 'issue' : 'pr'
    const state = k < 21 ? 'OPEN' : k < 49 ? 'MERGED' : 'CLOSED'
    const d =
      [0.012, 0.04, 0.09, 0.15, 0.28, 0.5, 0.7, 0.9, 1.2, 1.7, 2, 2.5, 3][k] ??
      (k < 21 ? k - 11 : (k - 21) * 0.72 + 0.1)
    const updated = stamp(k === 8 ? 12 : d, start),
      created = stamp((k === 8 ? 12 : d) + ((k * 13) % 11) + 1, start)
    const review =
      k === 0 ? 'CHANGES_REQUESTED' : k >= 5 && k <= 9 ? 'REVIEW_REQUIRED' : k > 9 ? 'APPROVED' : 'COMMENTED'
    const title =
      titles[k % 16] + ['', ' in development mode', ' on Windows', ' for nested packages'][Math.floor(k / 16)]
    const text =
      k === 0
        ? 'Please cover the case where the segment is invalidated during navigation.'
        : k === 1
          ? 'The browser integration job failed in the hydration suite.'
          : k === 2
            ? 'The base branch changed in the same file.'
            : k === 4
              ? 'Should this include hash fragments as well?'
              : state === 'MERGED'
                ? 'Pull request merged.'
                : 'Updated the implementation notes.'
    return {
      id: 'demo' + k,
      number,
      type,
      title,
      repo,
      state,
      updated,
      created,
      mergedAt: state === 'MERGED' ? updated : undefined,
      url: '',
      author: 'alex',
      assigned: k === 3,
      body:
        'Demo contribution · ' +
        title +
        '. Includes a minimal reproduction and regression coverage for the reported behavior.',
      labels: [k % 2 ? 'bug' : 'enhancement'],
      language: k % 2 ? 'JavaScript' : 'TypeScript',
      ...(type === 'pr'
        ? {
            review,
            sha: 'demo-head',
            checks: [
              { name: 'Browser tests', state: k === 1 ? 'FAILURE' : k === 6 ? 'IN_PROGRESS' : 'SUCCESS' },
            ],
            conversations:
              k === 4
                ? ['router.ts', 'search.ts'].map((path, j) => ({
                    id: 'sample-' + j,
                    actor: j ? 'sam' : 'coderabbitai[bot]',
                    at: updated,
                    url: '',
                    path,
                    line: 24 + j,
                    text: j
                      ? 'Could we add a regression test for repeated parameters?'
                      : '**Preserve duplicate keys.** Use `getAll()` to keep each value.',
                    resolved: false,
                    outdated: false,
                  }))
                : [],
            threads: k === 4 ? 2 : 0,
            ci: k === 1 ? 'FAILING' : k === 6 ? 'PENDING' : 'PASSING',
            merge: k === 2 ? 'CONFLICTING' : 'MERGEABLE',
          }
        : {}),
      events: [
        {
          at: k === 8 ? stamp(12, start) : updated,
          decision: k === 0 ? 'CHANGES_REQUESTED' : undefined,
          actor: k === 1 ? 'github-actions[bot]' : 'sam',
          text: k === 0 ? 'CHANGES_REQUESTED - ' + text : text,
          url: '',
        },
      ],
    }
  })
}
