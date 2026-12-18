# contriDeck

Track public open source work across repositories. Start with the action inbox to see review requests, conflicts, failing checks, assigned issues and personal reminders. Open an item to inspect its evidence. Use Analytics to compare outcomes across repositories and Programs to keep GSoC research and goals private.

### PR health and follow-ups

Open **Contributions → PR health** to inspect checks, merge conflicts, reviews and open threads across repositories. Select **Feedback** on a PR to narrow the Review tracker to that PR. Connected sync imports up to 30 inline thread previews per open PR, prioritizing active threads, plus 12 recent review and discussion events. A thread shows its first comment and latest reply. Use the GitHub links for full context. Marking feedback addressed is private and applies to that revision. A new reply can bring it back after sync.

**Follow-ups** queues quiet PRs and issues after seven days by default. Filter by repository to change the interval. Blockers, draft status, pending checks and approvals suppress automatic suggestions. You can schedule a specific private reminder in the item drawer. Copy and edit a draft, post it yourself on GitHub, then log the follow-up to restart the interval. The History filter shows up to 20 logged dates per item. New responses appear after refresh. No messages or emails are sent by the app.

## Deploy on Vercel

Follow [the Vercel setup guide](docs/vercel.md) for production GitHub sign-in, persistent storage and verification. This path runs without the Windows launcher, GitHub CLI or a pairing code.

## Run the packaged app

Use Node.js 22.15 or newer. On Windows run Start-contriDeck.cmd from the extracted folder. On other platforms run `npm run desktop` from that folder. The included dist build needs no npm installation to run. Open [the home page](http://localhost:4173) or [the demo](http://localhost:4173/demo). Keep the process running. The experimental SQLite notice on Node 22 is expected.

For your personal workspace, sign in to GitHub CLI on this computer, then click **Connect with GitHub** in the tab opened by the launcher. If prompted, paste the pairing code from the contriDeck terminal. Press Enter there for a new code. The launcher never needs a personal access token or an OAuth secret. Keep the terminal open during use.

| Workspace | Behavior |
| --- | --- |
| /demo | Synthetic example contributions. Browser-local notes and preferences. Reset in Settings. |
| /public/USERNAME | Read-only public lookup. Uses the server, with direct browser fallback when the GitHub request fails. Anonymous GitHub quota limits apply. Browser-local preferences. |
| /app | Personal launcher uses GitHub CLI. Hosted mode uses OAuth. Both support private notes and scheduled imports. |

The demo and public lookup do not prove ownership of a GitHub account. Never put secrets in notes. Browser-local workspaces are visible to anyone sharing that browser profile.

## Develop from source

Use npm with the included lockfile. Run commands in the project root.

```sh
npm ci
npm run dev
```

The dev command builds once and serves the client and API together. Restart after edits. To update the client while the server runs, use `npm run build` in a second terminal and reload. Migrations run on startup. The worker runs in the same Node process. See [configuration, deployment, troubleshooting and backups](docs/setup.md).

| Command | Purpose |
| --- | --- |
| npm run typecheck | Strict TypeScript client checks |
| npm run lint | Unused symbol and server syntax checks |
| npm test | Node integration tests with mocked GitHub, Vitest rule and outcome tests |
| npm run build | Type check and Vite production build |
| npm run test:e2e | Start a temporary loopback server on port 4302 and use a fresh Chromium profile. Set CHROME_PATH to the browser executable if Chrome is outside its default Windows path. |
| npm run desktop | Start the loopback-only personal server using GitHub CLI and contrideck-local.sqlite |
| npm start | Serve dist and the same-origin API |

## What to verify before launch

Hosted OAuth requires GitHub access, AUTH_GITHUB_ID, AUTH_GITHUB_SECRET and a separate base64 TOKEN_ENCRYPTION_KEY for 32 random bytes. See [setup](docs/setup.md) and [live verification](docs/implementation-roadmap.md). For the standalone Node server, deploy one persistent instance behind HTTPS with a protected writable SQLite volume. This project has no automatic deployment step.

## Scope and limits

- Imports cover public authored pull requests and issues, open assigned issues and bounded detail samples. Closed history uses overlapping time windows and daily reconciliation. Imports commit as a snapshot. A long first sync does not stream intermediate rows. Very large histories may hit the per-run page budget repeatedly. Warnings indicate incomplete coverage. No webhook or private repository access.
- Anonymous previews enrich up to six open PRs. Signed-in snapshots include up to 50 latest reviewers, ten recent comments and paginated thread and check summaries. Public detail tabs load additional conversation, inline feedback, commit and file pages directly from GitHub on demand. They use anonymous browser quota. Missing checks stay unknown. A public user lookup and signed-in results can differ.
- The activity feed reconstructs activity from available snapshots. It is not a complete event log. Inbox changes are local. Archive and read markers use the last update timestamp. Cross-tab preference edits use the last successful save. Keep each account's preferences under 512 KiB.
- Discovery shows up to 30 open issues per query. Saved opportunities are snapshots. Review project guidelines, assignments, community discussion and existing PRs manually.
- Analytics use imported cohorts and show denominators. Incomplete history prevents reliable first human review and requested-change turnaround times. Advanced column resizing, hosted portfolio publishing, managed job queues and production monitoring are outside this build. Notifications stay in the app.
- The GSoC planner supports manual targets, private notes, editable preparation data and local milestones. Organizations are not automatically verified. Check the [official timeline](https://developers.google.com/open-source/gsoc/timeline) before making plans.

## Design and engineering

Read [research](docs/research.md), [competitors](docs/competitive-analysis.md), [requirements](docs/product-requirements.md), [GitHub capabilities](docs/github-api-feasibility.md), [design](docs/design-direction.md), [architecture](docs/architecture.md), [roadmap](docs/implementation-roadmap.md) and [security](SECURITY.md).
