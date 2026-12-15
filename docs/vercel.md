# Deploy contriDeck on Vercel

Visitors click Connect with GitHub, authorize access on GitHub and return to /app. They do not need GitHub CLI, a pairing code or a local server. Keep the desktop launcher for personal offline development.

## One-time setup

1. Import [SiddheshCodes4554/ContriDeck](https://github.com/SiddheshCodes4554/ContriDeck) at [Vercel New Project](https://vercel.com/new). Select the repository root and Vite. Use Node.js 22.x or newer. Keep the build command npm run build and output directory dist. Deploy once to get the stable production domain. The demo and public lookups work without credentials.
2. Create an [OAuth App](https://github.com/settings/applications/new) named contriDeck. Use the actual production origin for Homepage URL. Append /auth/github/callback for Authorization callback URL. For example, if the homepage is https://contrideck.vercel.app, use https://contrideck.vercel.app/auth/github/callback. Leave device flow off. Generate a client secret and save it directly as a Vercel production secret.
3. Connect a dedicated persistent Upstash Redis database through [Vercel Marketplace](https://vercel.com/marketplace/upstash) or [Upstash Console](https://console.upstash.com/). Use the HTTPS REST URL and read-write REST token. Do not use a redis:// connection string or read-only token. Disable eviction, restrict access and plan backups for private notes. Check your provider's quotas and pricing.
4. In Vercel Project Settings, Environment Variables, set the following for Production only. Use separate credentials and databases for preview domains. Do not add VITE_ prefixes. Never put secrets in the repository or browser.

| Name | Value |
| --- | --- |
| APP_URL | Stable HTTPS origin with no path or trailing slash |
| AUTH_GITHUB_ID | GitHub OAuth App client ID |
| AUTH_GITHUB_SECRET | GitHub OAuth App client secret |
| TOKEN_ENCRYPTION_KEY | One persistent 32-byte random key encoded in base64 |
| UPSTASH_REDIS_REST_URL | Upstash HTTPS REST endpoint |
| UPSTASH_REDIS_REST_TOKEN | Upstash read-write REST token |

The integration also accepts KV_REST_API_URL and KV_REST_API_TOKEN when the Marketplace supplies those names. Set one pair only. Generate the encryption key locally once and store the result securely.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

5. Redeploy Production after saving the variables. Open /health on the production domain. The configured flag checks presence and key length only. It cannot confirm that the credentials work. Test Connect with GitHub in a private window. Verify the callback returns to /app, compare one real PR with GitHub, save a note, reload, sign out and sign back in. Test another account separately. Check that /api/session has no token or unrelated notes.

## Runtime

Vercel serves static Vite assets and rewrites the auth and API routes to api/deck.mjs. It uses the shared OAuth client, PKCE, one-use state, public-only scopes and AES-256-GCM credential encryption. Sessions use secure HttpOnly cookies. Only one login per GitHub account is active at a time. New logins supersede old sessions. Sign-out or disconnect removes server access credentials. Revoke the OAuth grant in GitHub Settings to revoke GitHub authorization too. Notes and snapshots remain until account deletion. Redis stores notes and snapshots in readable form. Protect the database and its backups accordingly.

The signed-in browser initiates the first sync and checks for due work while visible. Refresh is due after 15 minutes. Each invocation awaits completion. There is no long-running timer, SQLite write or CLI subprocess on Vercel. Closing the browser pauses scheduled refresh. Manual sync is available. Snapshot imports have a 3.1 MB budget and preferences have a 512 KiB limit. Large accounts can exceed the function timeout or API limits. The last committed snapshot remains available. Public profile and discovery requests can fall back to anonymous GitHub requests in the browser.

## Troubleshooting

- If the setup message appears, check the production origin, environment names, key format and redeployment. Use the same hostname throughout. Avoid temporary preview URLs.
- A callback error can mean mismatched GitHub credentials, a used or expired state, rejected scopes or a database error. Restart sign-in in the same browser and check restricted server logs. Never post a callback URL containing a code or state.
- For storage failures verify the REST endpoint, token, capacity and Redis command support. The adapter uses GETDEL, SET, INCR, HMGET, HSET and EVAL for conditional writes.
- Run npm ci, npm run lint, npm test, npm run build and npm run test:e2e before publishing. Local tests simulate hosted services. A production OAuth round trip is still needed.

## References

[GitHub OAuth flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) · [Vercel Node functions](https://vercel.com/docs/functions/runtimes/node-js) · [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite) · [Redis REST API](https://upstash.com/docs/redis/features/restapi)
