import { createApp } from './server.mjs'
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import assert from 'node:assert/strict'
const base = 'http://127.0.0.1:4302'
import { localLogin } from './local-github.mjs'
const desktop = localLogin(async (path) => {
  if (path === '/user') return { id: 42, login: 'desktop-fixture' }
  if (path.startsWith('/search/issues?')) {
    const q = new URL(path, base).searchParams.get('q')
    const items = q.includes('is:pr')
      ? [
          {
            node_id: 'PR_1',
            repository_url: 'https://api.github.com/repos/test/project',
            number: 17,
            title: 'Check profile sync',
            updated_at: '2026-12-15T00:00:00Z',
            created_at: '2026-12-12T00:00:00Z',
            state: 'open',
            pull_request: { merged_at: null },
          },
        ]
      : []
    return { total_count: items.length, items }
  }
  if (path === '/graphql')
    return {
      data: {
        nodes: [
          {
            id: 'PR_1',
            repository: { nameWithOwner: 'test/project', isPrivate: false },
            state: 'OPEN',
            url: 'https://github.com/test/project/pull/17',
            updatedAt: '2026-12-15T00:00:00Z',
            reviewDecision: 'CHANGES_REQUESTED',
          },
        ],
      },
    }
  throw Error('Unexpected request')
})
const launch = desktop.renew()
const server = createApp({ APP_URL: base, DB_PATH: ':memory:' }, fetch, undefined, undefined, desktop)
server.listen(4302, '127.0.0.1')
const profile = mkdtempSync(join(process.env.SHOTS || tmpdir(), 'contrideck-'))
const chrome = spawn(
  process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  [
    '--headless',
    ...(process.env.ISOLATED_SHELL === '1' ? ['--no-sandbox'] : []),
    '--disable-dev-shm-usage',
    '--disable-breakpad',
    '--disable-crash-reporter',
    '--disable-extensions',
    '--disable-gpu',
    '--no-default-browser-check',
    '--no-first-run',
    '--disable-background-networking',
    '--remote-debugging-port=0',
    '--user-data-dir=' + profile,
    'about:blank',
  ],
  { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] },
)
setTimeout(() => process.exit(1), 45000).unref()
let ws
try {
  const port = await new Promise((resolve, reject) => {
    chrome.on('error', reject)
    chrome.on('exit', (code) => reject(Error('Browser exited ' + code)))
    chrome.stderr.on('data', (d) => {
      if (process.env.DEBUG_CHROME) console.log(String(d).slice(0, 180))
      const m = String(d).match(/127.0.0.1:(\d+)\//)
      if (m) resolve(m[1])
    })
    wait(12000, null, { ref: false }).then(() => reject(Error('Chrome startup timeout')))
  })
  await wait(500)
  const target = await fetch('http://127.0.0.1:' + port + '/json/new?about:blank', { method: 'PUT' }).then(
    (r) => r.json(),
  )
  ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((r, j) => {
    ws.onopen = r
    ws.onerror = j
  })
  let seq = 0
  const pending = new Map(),
    errors = []
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.method?.includes('crash')) console.log(m)
    if (m.id) {
      pending.get(m.id)?.(m.result)
      pending.delete(m.id)
    }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description)
  }
  const send = (method, params = {}) =>
    new Promise((r) => {
      pending.set(++seq, r)
      ws.send(JSON.stringify({ id: seq, method, params }))
    })
  const js = async (expression) =>
    (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value
  const until = async (expr) => {
    for (let j = 0; j < 70; j++) {
      if (await js(expr)) return
      await wait(80)
    }
    throw Error(expr + ' failed: ' + (await js('document.body.innerText.slice(0,450)')) + errors)
  }
  const snap = async (name) => {
    if (process.env.SHOTS)
      writeFileSync(
        join(process.env.SHOTS, name + '.png'),
        Buffer.from((await send('Page.captureScreenshot')).data, 'base64'),
      )
  }
  await send('Page.navigate', { url: base })
  await send('Runtime.enable')
  const motion = (value) =>
    send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] })
  await motion('no-preference')
  for (const width of [1440, 390]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    })
    for (const path of [
      '/',
      '/demo',
      '/demo/inbox',
      '/demo/pull-requests',
      '/demo/issues',
      '/demo/repositories',
      '/demo/analytics',
      '/demo/discover',
      '/demo/programs',
      '/demo/goals',
      '/demo/portfolio',
      '/demo/settings',
      '/demo/insights',
    ]) {
      await send('Page.navigate', { url: base + path })
      await until('location.pathname===' + JSON.stringify(path) + ' && !!document.querySelector("main")')
      if (path === '/') {
        await until('document.querySelector(".night-art img")?.naturalWidth > 0')
        await wait(950)
      } else await wait(230)
      const overflow = await js('document.documentElement.scrollWidth-document.documentElement.clientWidth')
      if (overflow) errors.push(path + ' overflow ' + width + ': ' + overflow)
      if (['/', '/demo', '/demo/analytics', '/demo/programs'].includes(path))
        await snap('deck' + width + path.replaceAll('/', '_'))
      if (path === '/') {
        if (
          !(await js(
            '(()=>{const r=document.querySelector(".moon-cat").getBoundingClientRect();return !!document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest(".moon-cat")})()',
          ))
        )
          errors.push('Cat obscured ' + width)
        await js('document.querySelector(".moon-cat").click()')
        await until('!!document.querySelector(".cat-love")')
        await js('document.querySelector(".scene-control").click()')
        await until('document.querySelector(".scene-control").ariaLabel.startsWith("Play")')
        await js('document.querySelector(".scene-control").click()')
        await until('document.querySelector(".scene-control").ariaLabel.startsWith("Pause")')
        await js('document.querySelector("#product").scrollIntoView({behavior:"instant"})')
        await wait(350)
        await snap('tour' + width)
        await js('document.querySelectorAll(".tour-nav button")[1].click()')
        await until('document.querySelector(".tour-heading h3").textContent==="Action inbox"')
        await js('document.querySelectorAll(".tour-row")[1].click()')
        await until('document.querySelectorAll(".tour-row")[1].ariaPressed==="true"')
        await js('document.querySelector(".tour-stat:nth-child(2)").click()')
        await until('document.querySelector(".tour-heading h3").textContent==="Merged pull requests"')
        await js('document.querySelector("#features").scrollIntoView({behavior:"instant"})')
        await wait(300)
        await snap('features' + width)
        await motion('reduce')
        await until('document.querySelector(".scene-control").ariaLabel.startsWith("Play")')
        await motion('no-preference')
      }
    }
  }
  await send('Page.navigate', { url: base + '/demo/inbox' })
  await until('!!document.querySelector("[data-item]")')
  await js('document.querySelector("[data-item]").click()')
  await until('!!document.querySelector("dialog")')
  await wait(300)
  await snap('detail')
  await js(
    'Array.from(document.querySelectorAll("dialog button")).find(b=>b.textContent.trim()==="Archive")?.click()',
  )
  await until('localStorage.getItem("deck:/demo")?.includes("archive")')
  await send('Page.navigate', { url: base + '/demo/inbox' })
  await until('document.querySelectorAll("[data-item]").length===4')
  await js('document.querySelector("[data-item]").click()')
  await until('!!document.querySelector("dialog")')
  const clickButton = (label) =>
    js(
      'Array.from(document.querySelectorAll("dialog button")).find(b=>b.textContent.trim()===' +
        JSON.stringify(label) +
        ')?.click()',
    )
  await clickButton('Notes')
  await until('!!document.querySelector("dialog textarea")')
  await js('document.querySelector("dialog textarea").focus()')
  await send('Input.insertText', { text: 'Verify the test fixture' })
  await clickButton('Save note')
  await until('localStorage.getItem("deck:/demo").includes("Verify the test fixture")')
  await send('Page.navigate', { url: base + '/demo/settings' })
  await until('!!document.querySelector("select")')
  await js(
    'const choice=document.querySelector("select");choice.value="light";choice.dispatchEvent(new Event("change",{bubbles:true}))',
  )
  await until('!!document.querySelector(".workspace.light")')
  await send('Page.navigate', { url: base + '/demo/pull-requests?filter=Merged' })
  await until(
    'document.querySelectorAll("[data-item]").length===28 && !!document.querySelector(".workspace.light")',
  )
  await wait(230)
  await snap('deck-light')
  await js('document.querySelector(".quick").click()')
  await until('!!document.querySelector(".palette input")')
  await js('document.querySelector(".palette input").focus()')
  await send('Input.insertText', { text: 'Analytics' })
  await until('document.querySelector(".palette button")?.textContent==="Analytics"')
  await js('document.querySelector(".palette button").click()')
  await until('location.pathname==="/demo/analytics"')
  await send('Page.navigate', { url: base + '/#pair=' + launch })
  await until('!!document.querySelector(".ctas .primary") && location.hash===""')
  await wait(150)
  await js('document.querySelector(".ctas .primary").click()')
  await until('location.pathname==="/app" && !!document.querySelector("dialog")')
  await clickButton('Open workspace')
  await until('document.body.innerText.includes("Check profile sync") && !document.querySelector("dialog")')
  assert.ok(
    await js(
      'document.body.innerText.includes("desktop-fixture") && !document.body.innerText.includes("Demo data")',
    ),
  )
  await js('document.querySelector("[data-item]").click()')
  await until('!!document.querySelector("dialog")')
  await clickButton('Notes')
  await until('!!document.querySelector("dialog textarea")')
  await js('document.querySelector("dialog textarea").focus()')
  await send('Input.insertText', { text: 'Private desktop note' })
  await clickButton('Save note')
  await wait(250)
  await send('Page.navigate', { url: base + '/app/inbox?item=PR_1' })
  await until('location.pathname==="/app/inbox" && !!document.querySelector("dialog")')
  await clickButton('Notes')
  await until('document.querySelector("dialog textarea")?.value==="Private desktop note"')
  console.log(
    'Desktop pairing, imported review evidence and note persistence passed against a simulated CLI.',
  )
  assert.deepEqual(errors, [])
  console.log('Desktop and mobile routes, overflow checks, drawer and persisted archive passed.')
} finally {
  ws?.close()
  chrome.kill()
  server.close()
}
