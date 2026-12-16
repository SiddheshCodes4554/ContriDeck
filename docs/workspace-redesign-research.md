# contriDeck Focus

## Research and design decisions

| Reference | Problem and visible information | Detail and navigation | Decision for large imports |
| --- | --- | --- | --- |
| [Linear Inbox](https://linear.app/docs/inbox) | Many notifications compete for attention. Read status and priority help triage. | Select a record for context. Snoozing and read controls keep the working list short. | Keep one primary reason and the updated time. Offer keyboard movement and a separate archive. Avoid copying collaborative assignment actions into a read-only tool. |
| [Linear display options](https://linear.app/docs/display-options) and [GitHub filters](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/filtering-and-searching-issues-and-pull-requests) | Different users need different subsets of a long queue. | Primary views retain recognizable names. Additional predicates and columns belong in controls. | Preserve filter URLs, saved views and 60-row increments. Avoid a required query syntax. Group headings describe the loaded subset. |
| [Raycast Quicklinks](https://www.raycast.com/core-features/quicklinks) | Returning to a frequent destination should require little navigation. | Named destinations are searchable alongside commands. | Put saved views in Ctrl+K. Limit results to 50, promote exact matches and keep the sidebar discoverable. Skip launcher extensions. |
| [gh-dash](https://github.com/dlvhdr/gh-dash) | Developers need to move through work without losing the queue. | Separate the selected record from the list and keep movement on the keyboard. | Reuse the same detail component in the desktop preview and drawer. Avoid terminal density and shortcut-only commands. |
| [NN/g progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/) | Rarely used properties obscure the primary decision. | Offer secondary actions under specific labels. | Keep evidence one tab away and allow investigation of raw fields. Avoid hiding the reason behind a score. |
| [Dribbble developer dashboards](https://dribbble.com/tags/developer-dashboard) | Visual exploration of metric cards and contrasting panels. | Static mockups give limited evidence about navigation or large records. | Use spacing and typography for grouping. Drop speculative trend graphics. Validate with real rendered rows. |

Gallery access was uneven. These are design references and implementation decisions, not claims of user research or access to private product screens.

## Baseline audit and information inventory

Screens were captured locally with the Chrome test harness before implementation. The previous shell repeated identity and page labels, and collapsing removed all destinations. A compact icon rail preserves navigation. The marketing page retains its existing styles and routes.

| Screen | Primary | Secondary | Advanced | Redundant or unnecessary on first scan |
| --- | --- | --- | --- | --- |
| Overview | Ranked actions, next step, open distribution | Recent activity, active repositories, due goal | Full analytics and history | Decorative sparklines, repeated totals |
| Inbox and notifications | Title, reason, repo, number, update, pin, unread | Source event, next step, snooze, archive | Priority override, rule version and score | Long recommendation on every inbox row |
| PRs and issues | Title, repo, number, lifecycle or blocker, assignment or personal stage, updated | Description, author, labels, language, created, merged, review, CI, mergeability, threads | SHA, changed files, commits, individual checks, reviewer events and links | Repeated author and state, every filter visible |
| Repositories | Name, follow state, open PRs and issues, merges, attention, last activity | Guidelines, notes, relevant issues | License, language, stars, forks, upstream metadata | Per-project metric cards |
| Discover | Query, issue, assignment, labels, age | Discussion, links and saving | Language, recent activity, repository and label constraints | Suitability scores |
| Analytics and insights | Date range, coverage, completed outcomes, blockers, trend | Sortable comparison, time to merge | Calendar, definitions, sample limitations, exports | Extra charts without a distinct question |
| Activity | Actor, event, repo, time | Item context | Full conversation when available | Dumping all events on Overview |
| Programs | Edition, next milestone, target organizations, outstanding task | Preparation stage, repos, status and evidence | Ideas, mentor discussions and proposal notes | Acceptance predictions |
| Tasks and portfolio | Due group, title, completion, related notes | Due time, saved ideas, selected contributions | Export, bio, custom context | Imported technical fields |
| Settings and search | Account, appearance, destination, saved view | Connection, sync, shortcut preferences | Account controls and data export | Credentials, duplicate permanent actions |

## Verification notes

- The initial visual pass replaced cards with aligned action rows, compact metrics and a selected-item preview.
- The second pass adjusted mobile filters, tab wrapping, status colors and grouping. Analytics uses an event line with keyboard-focusable values. Open work is assigned to one category per item. The monthly figure requires a merge timestamp.
- The interaction pass covers keyboard movement, focus, account visibility, local notes, reminders, profile sizes and mobile navigation. The browser suite uses an in-memory server and simulated identities.
- From Overview, the top reason is visible without a click. Opening its evidence takes one selection and one tab or feedback link. From desktop Inbox the first item is selected automatically. A note takes the Notes tab, text entry and Save. A reminder takes Actions & reminders, a date and Set reminder. A repository filter takes the PR destination and a selection. These counts describe UI paths, not timed sessions with participants.
- The direct item URL opens a drawer over the list. Detailed tabs depend on available GitHub evidence. Demo records have no live GitHub links. Personal issue stages do not change GitHub. The app retains existing storage and import boundaries.
- Live OAuth, GitHub rate limits, real user imports, assistive technology and physical phones require separate validation. Screenshots use simulated viewport sizes. The local browser suite does not send contributions or change upstream data.

## Local results

Production build, TypeScript lint, 20 Node tests, 10 engine tests and the Chrome browser suite passed. Public fixtures included 0, 5, 20 and 350 records with a partial coverage warning. The browser test checks the GitHub destination without visiting it. A full-width desktop contribution view is available from the drawer. The narrow layout uses the full viewport directly. Recent palette selections last for the current session in memory.
