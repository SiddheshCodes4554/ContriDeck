# Changelog

Notable changes to contriDeck are recorded here. Upcoming fixes and improvements belong in [Unreleased] until we publish the next version.

## [Unreleased]

- The demo and public workspaces open when the preferences saved in the browser are damaged; only the damaged ones go back to their defaults.
- Missing and malformed dates, and dates more than one hour in the future, show as `unknown` instead of `now`. A date up to one hour ahead still shows as `now`, because the clocks of GitHub and the user's computer can differ.

## [0.1.0] - 2026-12-28

Initial public baseline of contriDeck, an MIT-licensed contribution workspace.

### Included

- Contribution dashboard, cross-repository pull requests, issues and action inbox.
- PR health signals, review conversation tracker, GitHub Markdown and private follow-up reminders.
- Repository and issue discovery, organization summaries and private watchlists.
- Contribution analytics, activity, program planning and portfolio.
- Interactive workspace tour, light and dark themes, public lookup and sample-data demo.
- GitHub-connected personal workspaces, local CLI-based launcher and self-hosted deployment documentation.
- Contributor guide, public roadmap and issue/PR templates.

### Known limitations

- The tracker imports public contribution snapshots, not a complete account event history. API limits and partial histories may affect totals.
- Review state and follow-up suggestions are advisory; check GitHub for authoritative status. Private actions do not write to GitHub.
- Setup and browser coverage vary by environment; report reproducible issues using the contribution guide.

[Unreleased]: https://github.com/SiddheshCodes4554/ContriDeck/compare/v0.1.0...main
[0.1.0]: https://github.com/SiddheshCodes4554/ContriDeck/releases/tag/v0.1.0
