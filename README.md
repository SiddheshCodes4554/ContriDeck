<p align="center">
  <img src="docs/images/banner.svg" alt="contriDeck — Your workspace for open source contributions" width="100%">
</p>

<p align="center">
  <a href="https://contri-deck.vercel.app/demo"><strong>Try the demo</strong></a> &nbsp; · &nbsp;
  <a href="https://contri-deck.vercel.app/">Open contriDeck</a> &nbsp; · &nbsp;
  <a href="#run-locally">Run locally</a> &nbsp; · &nbsp;
  <a href="docs/vercel.md">Deploy on Vercel</a>
</p>

<p align="center">
  See which pull requests need a fix, which are waiting for review, and where a maintainer just replied.<br>
  Track public GitHub contributions across repositories and keep your notes and reminders private.
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/night.webp">
  <img src="docs/images/overview.webp" alt="contriDeck overview with 47 pull requests, 28 merges, four awaiting review and five items needing attention" width="100%">
</picture>

<p align="center"><sub>All screenshots use sample contributions. The interactive demo needs no GitHub account.</sub></p>

## From a failing check to a follow-up

Open the [demo workspace](https://contri-deck.vercel.app/demo) and select **Workspace tour** for a guided walkthrough. Or try this workflow with the sample pull requests.

1. **Find the blocker.** In **Overview**, open the failing browser test under **Needs your attention**. The **Checks** tab shows which job failed. For a broader view, open **PR health** to compare checks, conflicts, requested changes and open threads.
2. **Read the feedback.** In **Review tracker**, filter by **Unresolved**. The sample Vite PR has a bot suggestion and a human review on different files. Mark one addressed privately. GitHub keeps its resolution state, and a new reply brings the thread back after sync.
3. **Decide when to follow up.** Open **Follow-ups** and pick a quiet PR. Set a reminder, dismiss the suggestion until activity changes, or edit a draft. You choose what to post on GitHub. Logging a sent follow-up restarts the waiting period.

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/images/health.webp"><img src="docs/images/health.webp" alt="Dark PR health view with requested changes and a failed CI job"></a>
      <br><strong>PR health</strong><br>Check the reason and suggested next action for each PR.
    </td>
    <td width="50%" valign="top">
      <a href="docs/images/reviews.webp"><img src="docs/images/reviews.webp" alt="Unresolved review threads with author, file and line number"></a>
      <br><strong>Review tracker</strong><br>Search by reviewer, file or comment and separate people from bots.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/images/follow-ups.webp"><img src="docs/images/follow-ups.webp" alt="Follow-up queue with an editable draft and reminder controls"></a>
      <br><strong>Follow-ups</strong><br>Set a waiting period per repository and see who responded.
    </td>
    <td width="50%" valign="top">
      <a href="docs/images/analytics.webp"><img src="docs/images/analytics.webp" alt="Analytics showing contribution outcomes for a selected date range"></a>
      <br><strong>Analytics</strong><br>Compare outcomes across repositories and time periods.
    </td>
  </tr>
</table>

## Beyond pull requests

| When you want to… | Open | What you can do |
| --- | --- | --- |
| Plan today's work | **Action inbox** | Prioritize assigned issues, review requests and reminders. Snooze work or archive it until something changes. |
| Find a contribution | **Discover** | Search open issues, save opportunities and check the original discussion before starting. |
| Compare target organizations | **Organizations** | Review your imported PR outcomes, open work and repository history by GitHub owner. Keep a private watchlist and jump into issue discovery. Rates describe your own imported data, not organization-wide acceptance. |
| Catch up after a break | **Activity** | Review changes between imports and jump back to the relevant contribution. |
| Prepare for GSoC | **Programs** | Track target organizations, research notes and milestones. Confirm dates against the [official timeline](https://developers.google.com/open-source/gsoc/timeline). |
| Collect examples of your work | **Portfolio** | Bring contributions together for an application or project update. |

## Choose a workspace

| Workspace | How to start | Where your changes live |
| --- | --- | --- |
| Demo | Open [`/demo`](https://contri-deck.vercel.app/demo) with sample data | This browser. Reset the demo in Settings. |
| Public lookup | Visit `/public/USERNAME` with a GitHub username | This browser. Anonymous GitHub rate limits apply. |
| Personal | Choose **Connect with GitHub** on the hosted app or local launcher | Your connected workspace, using hosted OAuth or the local GitHub CLI. |

> [!NOTE]
> contriDeck imports **public repositories only**. Notes, reminders and inbox actions stay in contriDeck. The app sends no emails and posts no comments. Anyone sharing your browser profile can see browser-local data. Keep credentials out of notes.

## Run locally

Install **Node.js 22.15+** with built-in SQLite enabled and npm. From a terminal, run

```sh
git clone https://github.com/SiddheshCodes4554/ContriDeck.git
cd ContriDeck
npm ci
npm run dev
```

Open [localhost:4173/demo](http://localhost:4173/demo). The development command builds the client once and starts the API and worker. After client edits, run `npm run build` in a second terminal and refresh. Restart the server after server changes.

<details>
<summary><strong>Connect a personal workspace with GitHub CLI</strong></summary>

Stop the development server first. With the client built, run

```sh
gh auth login
npm run desktop
```

Choose **Connect with GitHub** in the launcher tab. If prompted, paste the pairing code from the terminal. Press Enter there to request a new code. Keep the terminal open while you work.

The launcher binds to loopback and stores your workspace in `contrideck-local.sqlite`. It uses GitHub CLI credentials. You do not need to paste a token into the app. Node 22 may print an experimental SQLite notice.

If you have an extracted package that already includes `dist`, start **Start-contriDeck.cmd** on Windows or run `npm run desktop` on other platforms. The prebuilt package can run without installing npm dependencies.

</details>

<details>
<summary><strong>Self-host with GitHub OAuth</strong></summary>

- **Vercel** — Follow the [Vercel guide](docs/vercel.md) for GitHub OAuth, persistent Redis storage, secrets and sign-in verification.
- **Standalone Node** — Follow the [server guide](docs/setup.md) for a single persistent instance behind HTTPS with a protected SQLite volume. Migrations run on startup. Start the built app with `npm start`.

Both hosted options require `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` and a separate `TOKEN_ENCRYPTION_KEY` made from 32 random bytes encoded as base64. Store secrets in the deployment environment. Review the [security policy](SECURITY.md) before going live.

</details>

## How sync and reminders work

**Imports are snapshots.** A refresh collects public PRs and issues you authored, plus open issues assigned to you. Results appear when the import finishes. Check the warning banner before relying on totals for a large account. Missing checks remain unknown.

**Example: why three merges can mean 75%.** Suppose GitHub lists 10 PRs you opened in the selected period, but the latest sync imported only 8.

- **Merge rate:** Of the 8 imported PRs, 3 merged, 1 closed without merging and 4 are still open. Only the 4 completed PRs count, so the rate is **3 ÷ 4 = 75%**. The 2 missing PRs could change the rate after a later sync.
- **Checks:** Of the 4 open PRs, 2 have passing checks, 1 has failing checks and 1 has no check data. Only 3 have a known status. The fourth is unknown, so you can’t assume it passed.

Check the sync warning banner for import limits. In **Analytics**, expand **Coverage & metric definitions** to see which PRs count for your filters. To verify a synced PR, open its details, select **Open in GitHub** and review the PR’s **Checks** and **Conversation** tabs. Partial snapshots can’t establish exact review turnaround times.

**Reminders start at seven days.** Select a repository in **Follow-ups** to adjust its interval. Drafts, known blockers, pending checks and approved PRs pause automatic suggestions. A private reminder takes priority. The **History** filter shows up to 20 logged dates per item.

<details>
<summary><strong>Coverage, limits and privacy</strong></summary>

- Connected imports include up to 50 latest reviewers and ten recent discussion comments. The tracker shows up to 12 recent events and 30 inline thread previews per open PR, prioritizing active threads. Each preview includes the first comment and latest reply. Open GitHub for the full discussion.
- Anonymous previews enrich up to six open PRs. Detail tabs load additional conversation, inline feedback, commits and files using the browser's anonymous GitHub quota.
- Closed history uses overlapping time windows and daily reconciliation. Large histories can exceed the page budget. Scheduled imports do not use webhooks.
- Activity is reconstructed from snapshots. Analytics show the imported cohorts and denominators. Incomplete histories cannot establish exact review turnaround times.
- Discovery returns up to 30 open issues per query. Saved opportunities are snapshots. Verify assignments, guidelines and organization participation at the source.
- Read and archive markers follow the last update timestamp. Cross-tab edits use the last successful save. Keep each account's preferences under 512 KiB.

</details>

## Help shape contriDeck

New contributors are welcome! If you are preparing for GSoC or just getting started with open source, there are focused tasks that do not require access to a real GitHub account.

- [Good first issues](https://github.com/SiddheshCodes4554/ContriDeck/labels/good%20first%20issue) · [Help wanted](https://github.com/SiddheshCodes4554/ContriDeck/labels/help%20wanted)
- [Contribution guide](CONTRIBUTING.md) · [Public roadmap](ROADMAP.md) · [Changelog](CHANGELOG.md)

### Contributors

Thank you to everyone who improves contriDeck through code, documentation, testing and feedback. Meet the project's [GitHub contributors](https://github.com/SiddheshCodes4554/ContriDeck/graphs/contributors) and find a task to make your own contribution.


## Contributing

The client uses **React, TypeScript and Vite**. The Node backend reads GitHub REST and GraphQL data. Start with the [architecture](docs/architecture.md) or [GitHub API notes](docs/github-api-feasibility.md), then run the checks relevant to your change.

| Command | Checks |
| --- | --- |
| `npm run typecheck` | Strict TypeScript types |
| `npm run lint` | Unused symbols and server syntax |
| `npm test` | Node integration tests with mocked GitHub responses and Vitest rules |
| `npm run build` | Type checking and production client build |
| `npm run test:e2e` | Browser flows in a fresh Chromium profile on port 4302. Set `CHROME_PATH` if Chrome is outside the default Windows location. |

For UI changes, include desktop and mobile screenshots using the demo workspace. [Report a bug](https://github.com/SiddheshCodes4554/ContriDeck/issues/new) with reproduction steps. For sensitive issues, follow [SECURITY.md](SECURITY.md).

<p align="center">
  <a href="docs/product-requirements.md">Product</a> ·
  <a href="docs/design-direction.md">Design</a> ·
  <a href="docs/research.md">Research</a> ·
  <a href="docs/competitive-analysis.md">Comparisons</a> ·
  <a href="docs/implementation-roadmap.md">Roadmap</a>
</p>

## License

contriDeck is licensed under the [MIT License](LICENSE).
You are free to use, modify, and distribute the project under its terms.
Third-party components retain their respective licenses; see [THIRD-PARTY.txt](THIRD-PARTY.txt).
