# Implementation roadmap

Each stage has a verification gate. This sequence is a plan, not a completion claim.

| Stage | Deliverable | Gate |
| --- | --- | --- |
| Research | Product comparisons, evidence model, design and scope | Trace recommendations to official documentation or explicit product choices. |
| Foundation | Navigation, themes, demo, marketing, SQLite | Build from the lockfile. Start without credentials and verify clear demo labeling. |
| Identity and imports | OAuth, persistence, incremental and full refresh | Run a real callback and compare selected items with GitHub. Retry after revocation, interruption and rate limits. |
| Daily work | Overview, inbox, PRs, issues, repositories, notes and views | Verify persistence after reload, repeat import and account switch. |
| Intelligence | Evidence, prioritization, reminders | Cover conflicting signals, unknown evidence, deduplication and terminal states with deterministic tests. |
| Insights and discovery | Aggregates, filters, exports and opportunities | Recompute a sample independently. Check missing dates and empty datasets. |
| Programs | Organization watchlist, goals, timeline and proposals | Verify dates against Google and preserve private drafts. |
| Personal sign-in | Loopback pairing with GitHub CLI | Verify the active account, imported review status, repeat sync and private note persistence. |
| Release | Privacy, deletion, responsive layouts, accessibility and deployment | Test restore, isolation, keyboard access, reduced motion and mobile browser workflows before public launch. |

## First live validation

Use two consenting test accounts and an OAuth app configured for the intended origin. Compare one draft, one closed unmerged PR, one merge, a failing check and an assigned issue against their source pages. Run refresh twice. Verify notes never cross accounts. Disconnect one account during refresh and confirm no subsequent writes to it. Record timestamps, coverage warnings and outcome without saving credentials.
