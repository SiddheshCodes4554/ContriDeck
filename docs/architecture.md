# Architecture and data model

For the Vercel runtime see [the deployment guide](vercel.md). The SQLite architecture below applies to the Windows launcher and standalone Node server.

contriDeck uses a single Node process serving a Vite-built React client and a same-origin API. The TypeScript client uses CSS and Lucide icons. Server code uses ECMAScript modules, native fetch, crypto and SQLite. This keeps a single-host installation runnable without an external database or queue. SQLite requires persistent writable storage and a Node version with node:sqlite. A stateless function host is unsuitable.

## Ownership boundaries

| Component | Responsibility |
| --- | --- |
| src/types.ts | Shared client vocabulary for contribution facts, user metadata and view state |
| server.mjs | OAuth, session ownership, timers, persistence, HTTP and static files |
| github.mjs | GitHub requests, pagination, normalization, limits and partial evidence |
| migrations/001.sql | SQLite initialization and constraints |

Use the authenticated session's owner for reads and writes. Never derive authorization from a username or a requested item ID. A public username lookup proves no ownership. Keep OAuth exchange and decryption on the server. The AES-GCM credential envelope binds ciphertext to the GitHub ID. Keep its key separate from database backups. Contribution content and notes still require filesystem and backup protection.

## Persisted records

- **users** uses the stable numeric GitHub ID. Login is display metadata. Preferences hold private notes and view settings. Due time, warnings and checkpoints describe synchronization.
- **sessions** maps a session digest to one owner and expiry. Deleting an owner cascades to their sessions.
- **authorizations** contains temporary digests and expiration times for login attempts.
- **contributions** keys JSON facts by owner and GitHub node ID. Different contributors can track the same node without sharing private state. Repository and number are display references. Review, CI and merge evidence may be unavailable independently.

## Refresh lifecycle

The embedded scheduler looks for due connected users with sessions. An in-process guard prevents duplicate refreshes per user. Open records are rechecked and closed history uses an overlapping update window between wider reconciliations. Search results and detail requests are bounded. The adapter reconciles by node ID. The server checks credential continuity before committing so a disconnected account cannot be repopulated by an old request.

Transient failures retain cached records. Retry scheduling respects upstream rate limits. Treat warnings as incomplete coverage. Aggregates describe the imported dataset, never total GitHub activity.

## Scaling boundary

Run one application instance per database. Timer guards and request budgets are process-local. Before adding replicas, move ownership constraints to a shared transactional database, add leased jobs and distributed limits, version preference updates, and exercise account deletion during concurrent refreshes. Do not put OAuth secrets in Vite variables.
