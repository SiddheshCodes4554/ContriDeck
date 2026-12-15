# GitHub API feasibility

This is a capability review. See the adapter and setup guide for the exact fields currently imported.

## Access model

[OAuth web flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) supports state and S256 PKCE. Correlate the callback with the initiating browser, exchange on the server, then identify the account by GitHub ID. Check granted scopes. [No scope](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps) covers public read access. Do not request public_repo just to read public metadata because it also permits writes.

[Notifications](https://docs.github.com/en/rest/activity/notifications) require additional access. An app-local inbox avoids that dependency. [Repository webhooks](https://docs.github.com/en/webhooks/creating-webhooks) require administrative access that a contributor often lacks. A future [GitHub App](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/choosing-permissions-for-a-github-app) could subscribe to installed repositories with fine-grained read permissions for issues, PRs, checks and statuses. Coverage would depend on installation and owner approval.

## Evidence map

| Question | Source | Interpretation |
| --- | --- | --- |
| What belongs to this contributor? | [REST search](https://docs.github.com/en/rest/search/search) | Separate author and assignee queries. Deduplicate overlap by stable ID. Search caps at 1,000 results per query and may be incomplete. Split large histories by date for deeper backfills. |
| Was this merged? | [PR detail](https://docs.github.com/en/rest/pulls/pulls) | Check merged evidence before treating closed as unmerged. Mergeability may be null during computation. |
| Are changes requested? | [Reviews](https://docs.github.com/en/rest/pulls/reviews) and [GraphQL pulls](https://docs.github.com/en/graphql/reference/pulls) | Prefer the current decision. Prior reviews may be dismissed or superseded. Unresolved review threads are a separate signal. Truncated connections cannot establish an exact count. |
| Did checks pass? | [Suites and runs](https://docs.github.com/en/graphql/reference/checks) and [commit statuses](https://docs.github.com/en/rest/commits/statuses) | Inspect the latest head. A suite groups runs, and legacy statuses may also matter. Missing access, no checks and success require separate treatment. Failure alone does not establish that a check is required. |

## Request design

Use bounded pages, stable upserts and overlap at the synchronization boundary. A failed page must not advance the last successful checkpoint. Revisit open items because CI can change independently of the search timestamp. Never prune absent rows from partial search results.

[GraphQL connections](https://docs.github.com/en/graphql/guides/using-pagination-in-the-graphql-api) require a page size from 1 to 100. Each nested connection has its own cursor. Budget by [query cost and node count](https://docs.github.com/en/graphql/overview/rate-limits-and-query-limits-for-the-graphql-api), and inspect errors even on HTTP 200.

[REST limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) vary by resource and authentication. Honor Retry-After and reset headers. Back off on transient failures. Where endpoints return validators, [authenticated conditional requests](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api) can save primary quota on 304. Cache keys must include identity and representation.
