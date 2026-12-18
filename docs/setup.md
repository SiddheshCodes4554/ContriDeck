# Running contriDeck

For Vercel use [the hosted setup guide](vercel.md). The following instructions cover the Windows launcher and standalone Node runtime.

Use Node.js 22.15+ with the built-in SQLite module enabled. Node 22.15 warns that the SQLite API is experimental. Run from the repository root. In PowerShell, npm.cmd also works when script execution is restricted.

```sh
npm ci
npm run build
npm start
```

Visit http://localhost:4173 using the exact hostname configured in APP_URL. The web client and API share one origin. Without credentials, use the demo or look up a public username. GitHub network access is necessary for a public lookup. An anonymous lookup cannot authenticate a user or write a signed-in workspace. The server allows three anonymous searches per minute across all visitors, with GitHub's own limits also applying.

## Personal GitHub CLI mode

Run Start-contriDeck.cmd on Windows or node desktop.mjs on other systems. Run only one server at once. This mode binds to 127.0.0.1 and uses http://localhost:4173. The separate database contrideck-local.sqlite stores public snapshots, notes and preferences by GitHub ID. No OAuth application registration is needed. Keep this mode on a trusted personal computer. Never proxy it to a public network.

1. Confirm the desired account with `gh auth status`. If needed, install [GitHub CLI](https://cli.github.com/) and run `gh auth login --hostname github.com`.
2. Click Connect with GitHub. The launcher gives your browser a one-time random pairing code in a URL fragment. The app removes the fragment before requesting a session. If opening manually, paste the terminal code into the pairing form. Codes expire after ten minutes. Press Enter in the terminal to renew.
3. Public imports refresh every 15 minutes when a paired session is active. Only public authored or assigned contributions are queried. The server uses gh api for identity, fixed public searches and read-only GraphQL requests. The CLI manages its credentials. Account ID is checked before and after imports. If you switch accounts, disconnect and pair again. The launcher pairs one browser at a time and sessions end on restart or after 24 hours.
4. Discovery and public profiles use anonymous GitHub API requests. When the server returns an upstream connection failure the browser can retry directly. Respect GitHub rate limits. The public preview refreshes every 30 minutes while visible. It only enriches the six most recently updated open PRs.
5. Keep local database files out of shared folders. Closing the server ends sync. Disconnect does not sign you out of GitHub CLI.

## Configure OAuth

1. Visit [Developer settings](https://github.com/settings/developers), choose OAuth Apps, and register a new OAuth application. Use a dedicated development app named `contriDeck Local`.
2. Set the homepage to `http://localhost:4173` and authorization callback to `http://localhost:4173/auth/github/callback`. Leave device flow disabled.
3. Copy .env.example to .env. Put the client ID in AUTH_GITHUB_ID. Generate a client secret and set AUTH_GITHUB_SECRET. Generate a separate key on the host using `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`. Store its output as TOKEN_ENCRYPTION_KEY. Keep all secrets out of source control, client bundles and logs. Preserve this key across restarts.
4. Restart using `npm start`. Check that `/api/session` shows configured before signing in. Choose GitHub sign-in and inspect the permission screen. The authorization passes an empty scope for public read access. If GitHub returns a broader grant, revoke the old authorization in GitHub settings and try again. See [OAuth scopes](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps) and [web application flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps).
5. Verify the signed-in profile and a known public PR against GitHub. Wait for sync to finish. Test note persistence after reload. Inspect the account export for the correct user's preferences and contributions. Test with two separate browsers to verify isolation.
6. Disconnect the test account. Verify that /api/session no longer identifies a user, including in other signed-in browsers. Reconnect to recover saved notes. Disconnect removes local credentials and terminates sessions. To revoke GitHub's grant too, remove the OAuth app in [Authorized OAuth Apps](https://github.com/settings/applications). Sign out only removes the current session. Account deletion removes local data for the signed-in user, including sessions and notes. Backups have their own retention.

Sessions expire after 14 days. The server hashes random session IDs and uses HttpOnly, SameSite=Lax cookies with Secure and __Host- names on HTTPS. One-use state and PKCE bind the callback to the browser. AES-256-GCM protects stored GitHub credentials with the numeric GitHub ID as authenticated data. Expiring tokens refresh during sync. If refresh fails or access is revoked, sign in again. The app does not request private repositories, notifications or webhook installation.

## Single-host deployment

- Run one long-lived Node process under an unprivileged account with a process supervisor. Use a dedicated production OAuth application, an HTTPS APP_URL and its matching HTTPS callback. Set PORT to an internal listener such as 4173 behind the proxy. HOST defaults to 127.0.0.1. Preserve the public Host header exactly and forward Origin. Enforce TLS, body limits and client rate limits at the proxy. Never log query strings, cookies, headers with secrets, bodies or OAuth codes.
- Provide environment variables via a secret manager. Store DB_PATH on a persistent, writable, restricted local volume outside dist. Protect notes and contribution data with disk encryption. SQLite stores these in plaintext. Never serve the repository root or database files. The default filename is contrideck.sqlite.
- Back up before upgrading. With the service stopped, copy the database and any adjacent -wal and -shm files as a set. Encrypt backups, restrict access, define expiration and test recovery separately. Preserve the encryption key separately. Restoring a previous version requires matching the database and application version.
- Run the build commands above and start the server. Startup applies migrations/001.sql automatically under a transaction. No database daemon, migrations CLI or separate worker is required. /health should return HTTP 200 and an affirmative ok value. Check /api/session and one OAuth flow after deployment. Alert on failed health probes, process restarts and disk exhaustion.
- The embedded worker polls persisted due times every 15 seconds, refreshes accounts with valid sessions and schedules successful runs every SYNC_MINUTES (default 15). Open items refresh each pass. Closed history uses overlapping update windows and a daily reconciliation. Failed attempts back off with jitter and respect reported rate reset times. Partial snapshots can contain retained records. Warnings prevent advancing the successful checkpoint. Job scheduling resumes on process restart. Avoid ephemeral serverless instances and multiple application replicas. Scaling out would require shared storage, coordinated job leases and distributed rate limiting.

## Troubleshooting and tests

- A host error means the browser or proxy is using a different hostname or port from APP_URL. A 403 on a save can indicate a mismatched Origin.
- A failed callback may mean cookies were blocked, the code was reused, authorization took longer than ten minutes, credentials are invalid or connectivity failed. Start a fresh sign-in.
- Missing checks or reviews may reflect upstream access, incomplete results or request limits. Verify directly on GitHub. A stale snapshot after network failure stays available until a successful refresh.
- Run `node --test server.test.mjs` for loopback tests with mocked GitHub responses and in-memory SQLite. These tests do not prove live access. Run `npm test` for the project suite.

## Account administration

Open `/admin` on the server whose accounts you want to inspect. The local launcher, standalone server and Vercel deployment each use their own data store. The directory is disabled until both server variables are configured. Never prefix them with VITE_.

1. Choose a unique administrator username and a long random password from a password manager.
2. Generate the salted hash locally. For example, in PowerShell 7, use the following command with a single-line ASCII password. The prompt masks input. Only the salt and hash are printed.

```powershell
Read-Host -MaskInput 'Admin password' | node -e "const c=require('node:crypto'),s=c.randomBytes(16).toString('hex'),p=require('node:fs').readFileSync(0,'utf8').trimEnd(); if(p.length<16||p.length>256)throw Error('Use 16 to 256 characters');console.log(s+':'+c.scryptSync(p,s,32,{N:32768,maxmem:67108864}).toString('hex'))"
```

3. Set `ADMIN_USERNAME` and `ADMIN_PASSWORD_HASH` in the ignored local .env or in Vercel production environment variables. Use the full salt:hash output. Restart the server or redeploy. Changing either value invalidates existing admin cookies. Sign out after use. Sessions expire after one hour.

The directory lists retained GitHub accounts, including disconnected users. Existing accounts can lack registration or login dates. Account deletion removes the activity record. Live means an active session with a sign-in or visible workspace update within two minutes. Demo and public lookups are excluded. The page refreshes every 30 seconds while visible.

Connected indicates stored credentials, not a live check against GitHub. Hosted logout clears the connection. Standalone server logout ends the session but retains the connection for scheduled imports until disconnect. The directory cannot detect external revocation immediately.
