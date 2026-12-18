import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { createApp } from './server.mjs'
import { localLogin } from './local-github.mjs'
import { execFile } from 'node:child_process'

const localEnv = existsSync('.env') ? parseEnv(readFileSync('.env', 'utf8')) : {}
const base = 'http://localhost:4173'
const desktop = localLogin(undefined, (code) => {
  console.log('One-time pairing code (valid 10 minutes): ' + code)
})
const app = createApp(
  {
    ADMIN_USERNAME: process.env.ADMIN_USERNAME ?? localEnv.ADMIN_USERNAME,
    ADMIN_PASSWORD_HASH: process.env.ADMIN_PASSWORD_HASH ?? localEnv.ADMIN_PASSWORD_HASH,
    APP_URL: base,
    DB_PATH: 'contrideck-local.sqlite',
    SYNC_MINUTES: process.env.SYNC_MINUTES,
  },
  fetch,
  undefined,
  undefined,
  desktop,
)
app.on('error', (err) => {
  console.error(
    err.code === 'EADDRINUSE'
      ? 'Port 4173 is already in use. Stop the previous server before restarting.'
      : 'Could not start the local server.',
  )
  process.exitCode = 1
})
app.listen(4173, '127.0.0.1', () => {
  console.log('contriDeck is running at ' + base + '. Press Ctrl+C to stop.')
  console.log('Connect with GitHub uses your current GitHub CLI account. Keep the pairing code private.')
  const code = desktop.renew()
  if (process.platform === 'win32' && !process.env.NO_BROWSER)
    execFile(
      'rundll32.exe',
      ['url.dll,FileProtocolHandler', base + '/#pair=' + code],
      { windowsHide: true },
      (err) => {
        if (err) console.log('Open ' + base + ' and paste the pairing code.')
      },
    )
  if (process.stdin.isTTY) {
    console.log('Press Enter here to generate a fresh code.')
    process.stdin.on('data', () => desktop.renew())
  }
})
