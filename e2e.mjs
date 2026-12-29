import { randomBytes, scryptSync } from 'node:crypto'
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
const pass = randomBytes(16).toString('hex'),
  salt = randomBytes(16).toString('hex')
const server = createApp(
  {
    ADMIN_USERNAME: 'test',
    ADMIN_PASSWORD_HASH:
      salt + ':' + scryptSync(pass, salt, 32, { N: 32768, maxmem: 64 * 1024 * 1024 }).toString('hex'),
    APP_URL: base,
    DB_PATH: ':memory:',
  },
  fetch,
  undefined,
  undefined,
  desktop,
)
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
setTimeout(() => process.exit(1), 90000).unref()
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
  const pressTour = async (label) => {
    const selector =
      'Array.from(document.querySelectorAll("dialog[open] button")).find(b=>b.textContent.trim()===' +
      JSON.stringify(label) +
      ')'
    await until('!!' + selector)
    await js(selector + '.click()')
  }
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
      '/demo/health',
      '/demo/reviews',
      '/demo/follow-ups',
      '/demo/analytics',
      '/demo/discover',
      '/demo/organizations',
      '/demo/programs',
      '/demo/goals',
      '/demo/portfolio',
      '/demo/settings',
      '/demo/insights',
    ]) {
      await send('Page.navigate', { url: base + path })
      await until('location.pathname===' + JSON.stringify(path) + ' && !!document.querySelector("main")')
      if (path === '/') {
        await until('!!document.querySelector(".mk-h1") && !!document.querySelector(".cd-mark")')
        await until('document.fonts.status==="loaded"')
        await wait(450)
      } else await wait(230)
      if (path === '/demo') {
        if (width === 1440) {
          await until('!!document.querySelector(".tourIntro")')
          await snap('tour-intro')
          await pressTour('Skip tour')
          await until('!document.querySelector("dialog")')
          await send('Page.reload')
          await until('!!document.querySelector(".dashboardSummary")')
          await wait(250)
          assert.equal(await js('!!document.querySelector("dialog")'), false)
        }
        const before = await js('localStorage.getItem("deck:/demo")')
        if (width === 390) await js('document.querySelector(".top .icon").click()')
        await js('document.querySelector("aside [title*=tour]").click()')
        await pressTour('Start tour')
        await until('!!document.querySelector(".guided[open] .summaryGrid")')
        await js('document.querySelector(".guided .summaryGrid button:nth-child(3)").click()')
        await until('document.querySelectorAll(".guided [data-item]").length===28')
        await pressTour('Return to lesson')
        await until('document.querySelector(".guided footer b")?.textContent==="Step 1 of 19"')
        await pressTour('Next')
        await pressTour('Back')
        for (let n = 1; n <= 19; n++) {
          await until('document.querySelector(".guided footer b")?.textContent==="Step ' + n + ' of 19"')
          await wait(n === 1 ? 260 : 110)
          if ([1, 2, 4, 5, 12, 17].includes(n)) await snap('tour-' + width + '-' + n)
          const clipped = await js(
            'Array.from(document.querySelectorAll(".guided,.guided>.practice,.guided>.lesson,.guided>footer")).filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className)',
          )
          if (clipped.length) errors.push('Tour overflow ' + width + ' step ' + n + ' ' + clipped)
          if (n === 1) {
            const point = await js(
              '(()=>{const el=document.querySelector(".guided .actionRow");el.scrollIntoView({block:"center"});const r=el.getBoundingClientRect();return {x:r.left+50,y:r.top+20}})()',
            )
            for (const type of ['mousePressed', 'mouseReleased'])
              await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 })
            await until('!!document.querySelector(".guided dialog[open]")')
            await send('Input.dispatchKeyEvent', {
              type: 'keyDown',
              key: 'Escape',
              code: 'Escape',
              windowsVirtualKeyCode: 27,
            })
            await send('Input.dispatchKeyEvent', {
              type: 'keyUp',
              key: 'Escape',
              code: 'Escape',
              windowsVirtualKeyCode: 27,
            })
            await until(
              '!document.querySelector(".guided dialog[open]") && !!document.querySelector(".guided[open]")',
            )
          }
          if (n === 2) {
            await pressTour('Waiting')
            await until(
              'document.querySelector(".guided .views [aria-pressed=true]")?.textContent==="Waiting"',
            )
          }
          if (n === 4) {
            await js('document.querySelector(".guided textarea").focus()')
            await send('Input.insertText', { text: 'Practice only' })
            await pressTour('Save note')
            await until('document.querySelector(".guided .cd-detail").innerText.includes("Saved")')
          }
          await pressTour(n === 19 ? 'Finish tour' : 'Next')
        }
        await until('!document.querySelector("dialog")')
        assert.equal(await js('localStorage.getItem("deck:/demo")'), before)
        assert.equal(await js('location.pathname'), '/demo')
        console.log('Tour steps, replay and practice isolation passed at ' + width)
        assert.deepEqual(
          await js('Array.from(document.querySelectorAll(".summaryGrid strong"), el=>el.textContent)'),
          ['47', '12', '28', '4'],
        )
        assert.deepEqual(await js('Array.from(document.querySelectorAll(".pulse b"), el=>el.textContent)'), [
          '7',
          '9',
          '5',
          '80%',
        ])
      }
      if (path === '/demo/organizations') {
        await until('document.querySelectorAll(".org-card").length===8')
        await js('document.querySelector(".org-card .org-watch").click()')
        await until('document.querySelector(".org-card .org-watch")?.getAttribute("aria-pressed")==="true"')
        await js('document.querySelector(".org-toolbar .org-watch").click()')
        await until('document.querySelectorAll(".org-card").length===1')
        await js('document.querySelector(".org-card .org-view").click()')
        await until('!!document.querySelector(".org-profile")')
        await js('document.querySelector(".org-profile .org-watch").click()')
        await until('document.querySelector(".org-profile .org-watch")?.getAttribute("aria-pressed")==="false"')
        await js('document.querySelector(".org-back").click()')
        await until('!!document.querySelector(".org-toolbar")')
        await js('document.querySelector(".org-toolbar .org-watch").click()')
        await until('document.querySelectorAll(".org-card").length===8')
      }
      const overflow = await js('document.documentElement.scrollWidth-document.documentElement.clientWidth')
      if (overflow) errors.push(path + ' overflow ' + width + ': ' + overflow)
      if (
        [
          '/',
          '/demo',
          '/demo/health',
          '/demo/reviews',
          '/demo/follow-ups',
          '/demo/analytics',
          '/demo/programs',
        ].includes(path)
      )
        await snap('deck' + width + path.replaceAll('/', '_'))
      if (path === '/demo/reviews') {
        await js('document.querySelector(".reviewEntry .btn").click()')
        await until('document.querySelector(".reviewEntry .btn")?.textContent.includes("Undo")')
        await until('localStorage.getItem("deck:/demo").includes("addressed")')
        await js('document.querySelector(".reviewEntry .btn").click()')
      }
      if (path === '/demo/follow-ups') {
        await js('document.querySelector(".followActions .btn").click()')
        await until(
          'document.querySelector(".healthCenter").innerText.includes("Scheduled") && document.querySelector(".healthCenter").innerText.includes("Clear reminder")',
        )
        await js(
          'Array.from(document.querySelectorAll(".followActions .btn")).find(b=>b.textContent==="Clear reminder").click()',
        )
        await until('!document.querySelector(".healthCenter").innerText.includes("Clear reminder")')
      }
      if (path === '/') {
        // The floating navbar should contain every visible control, even before scrolling.
        for (const navWidth of width === 1440 ? [1081, 1024, 1440] : [320, 390]) {
          await send('Emulation.setDeviceMetricsOverride', {
            width: navWidth,
            height: 900,
            deviceScaleFactor: 1,
            mobile: false,
          })
          await wait(100)
          assert.ok(
            await js(`(() => {
            const nav = document.querySelector('.mk-nav-inner')
            const r = nav.getBoundingClientRect()
            return r.left > 0 && r.right < document.documentElement.clientWidth &&
              getComputedStyle(nav).backgroundColor !== 'rgba(0, 0, 0, 0)' &&
              [...nav.querySelectorAll('a, button')].filter(el => el.getClientRects().length)
                .every(el => el.getBoundingClientRect().right <= r.right &&
                  el.getBoundingClientRect().left >= r.left)
          })()`),
            'Floating navbar must fit at ' + navWidth + 'px',
          )
        }
        if (width === 390) {
          await js('document.querySelector(".mk-mobile-btn").click()')
          await until('document.querySelector(".mk-mobile-btn").ariaExpanded==="true"')
          await snap('nav-mobile-open')
          await js('window.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape"}))')
          await until('document.querySelector(".mk-mobile-btn").ariaExpanded==="false"')
        }
        await js('document.querySelector("#router").scrollIntoView({behavior:"instant"})')
        await wait(250)
        assert.ok(
          await js(`(() => {
          const nav = document.querySelector('.mk-nav-inner').getBoundingClientRect()
          return nav.top >= 0 && nav.top < 24 &&
            document.querySelector('#router').getBoundingClientRect().top > nav.bottom
        })()`),
          'Sticky navbar must leave the anchor destination visible',
        )
        await snap('router' + width)
        await js('document.querySelectorAll(".mk-segmented button")[1].click()')
        await until(
          'document.querySelectorAll(".mk-segmented button")[1].getAttribute("aria-checked")==="true"',
        )
        await wait(520)
        await snap('sorted' + width)
        await js('document.querySelectorAll(".mk-flow-node")[1].click()')
        await until('document.querySelectorAll(".mk-flow-node")[1].getAttribute("aria-selected")==="true"')
        await js('document.querySelector("#lifecycle").scrollIntoView({behavior:"instant"})')
        await wait(200)
        await snap('lifecycle' + width)
        await js('document.querySelector("#capabilities").scrollIntoView({behavior:"instant"})')
        await wait(200)
        await snap('capabilities' + width)
        await js('document.querySelector("#lookup").scrollIntoView({behavior:"instant"})')
        await wait(200)
        await snap('lookup' + width)
        await motion('reduce')
        await until('getComputedStyle(document.querySelector("[data-reveal]")).opacity==="1"')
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
  await until('!!document.querySelector(".mk-hero .mk-btn-paper-lg") && location.hash===""')
  await wait(150)
  await js('document.querySelector(".mk-hero .mk-btn-paper-lg").click()')
  await until('location.pathname==="/app" && !!document.querySelector("dialog")')
  await clickButton('Open workspace')
  await pressTour('Skip tour')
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
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  })
  await send('Page.navigate', { url: base + '/demo/inbox' })
  await until('!!document.querySelector(".inspection")')
  await js('document.querySelector("[data-item]").focus()')
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowDown' })
  await until(
    'document.querySelectorAll("[data-item]")[1]===document.activeElement && document.querySelector(".inspection h2").innerText===document.activeElement.querySelector("strong").innerText',
  )
  const focusedItem = await js('document.activeElement.dataset.item')
  for (const [key, windowsVirtualKeyCode] of [['Enter', 13], ['Escape', 27]]) {
    if (key === 'Escape') await until('!!document.querySelector("dialog[open]")')
    for (const type of ['keyDown', 'keyUp'])
      await send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode })
  }
  await until('!document.querySelector("dialog[open]")')
  assert.equal(await js('document.activeElement.dataset.item'), focusedItem, 'Restore the opening inbox row')
  await js('document.querySelector(".inspection .cd-personal summary").click()')
  await js(`{
    const field=document.querySelector('.inspection input[type=datetime-local]')
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(field,'2031-01-01T10:00')
    field.dispatchEvent(new Event('input',{bubbles:true}))
  }`)
  await js('document.querySelector(".inspection .cd-personal form button").click()')
  await until('localStorage.getItem("deck:/demo").includes("2031")')
  await js(`document.querySelector('aside [aria-label="Tasks & notes"]').click()`)
  await until(
    'document.body.innerText.includes("Verify the test fixture") && document.body.innerText.includes("2031")',
  )
  const fixture = () => {
    const original = window.fetch
    window.fetch = async (input, ...rest) => {
      if (
        String(input).startsWith('https://api.github.com/repos/test/repo0/') &&
        String(input).includes('/comments?')
      ) {
        return Response.json([
          {
            user: { login: 'coderabbitai[bot]' },
            created_at: '2026-12-17T10:00:00Z',
            html_url: 'https://github.com/test/repo0/pull/1',
            body: '<!-- coderabbitai-generated -->\n<!-- review_stack_entry_start -->\n\n<a href="https://example.com/change"><picture><source srcset="https://example.com/demo.svg"><img src="https://example.com/button.svg" alt="Explain Change →"></picture></a>\n\n<!-- review_stack_entry_end -->\n\n> [!NOTE]\n> ## Reviews paused\n>\n> This branch is under **active development**. Automatic reviews will resume when activity slows down.\n>\n> To start a review now, post `@coderabbitai review` in a comment.\n\n### Review checklist\n\n- [x] Add a shortcut to open search\n- [ ] Update the [keyboard shortcuts guide](https://example.com/docs)\n\n```ts\nconst shortcut = "Ctrl + F"\n```\n\n<details><summary>Review details</summary>\n\n| File | Result |\n| --- | --- |\n| index.ts | Passed |\n\n</details>\n\n<script>window.injected = 1</script>\n\n[Review guidelines](javascript:alert(1))',
          },
        ])
      }
      if (!String(input).startsWith('/api/public?')) return original(input, ...rest)
      const count = Number(location.pathname.split('/')[2])
      const now = new Date().toISOString()
      return Response.json({
        warning: 'Partial import fixture',
        items: Array.from({ length: count }, (_, i) => ({
          id: 'ID' + i,
          repo: 'test/repo' + (i % 3),
          number: i + 1,
          type: 'pr',
          title: i === 0 ? 'Add a keyboard shortcut for search' : 'Fixture ' + i,
          created: now,
          updated: now,
          state: i < 20 ? 'OPEN' : 'CLOSED',
          review: i === 0 ? 'CHANGES_REQUESTED' : 'UNKNOWN',
          ci: i === 1 ? 'FAILING' : 'UNKNOWN',
          url: 'https://github.com/test/repo' + (i % 3) + '/pull/' + (i + 1),
        })),
      })
    }
  }
  await send('Page.enable')
  await send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + fixture.toString() + ')()' })
  await js('localStorage.setItem("deck:/public/350", JSON.stringify({theme:"dark"}))')
  for (const count of [0, 5, 20, 350]) {
    await send('Page.navigate', { url: base + '/public/' + count + '/pull-requests?filter=All' })
    await until(
      'location.pathname==="/public/' +
        count +
        '/pull-requests" && document.body.innerText.includes("Partial import fixture") && document.querySelectorAll("[data-item]").length===' +
        Math.min(count, 60),
    )
  }
  await pressTour('Skip tour')
  await js('document.querySelector("[data-item]").click()')
  await until(`!!document.querySelector('dialog a[href="https://github.com/test/repo0/pull/1"]')`)
  await clickButton('Conversation')
  await until('!!document.querySelector("dialog .mdAlert.note h2")')
  assert.deepEqual(
    await js(`Array.from(document.querySelectorAll('dialog article .cdMarkdown a'),a=>a.href)`),
    ['https://example.com/change', 'https://example.com/docs'],
  )
  assert.equal(
    await js(
      `document.querySelector('dialog article .cdMarkdown').innerText.includes('review_stack_entry')||!!document.querySelector('dialog article :is(script,img,source,iframe)')||!!window.injected`,
    ),
    false,
  )
  await until(
    '!!document.querySelector("dialog article .cdMarkdown details table") && !!document.querySelector("dialog article pre code") && !!document.querySelector("dialog article input:checked")',
  )
  await until('!!document.querySelector(".workspace:not(.light) .mdAlert.note")')
  await wait(300)
  await snap('conversation')
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 850,
    deviceScaleFactor: 1,
    mobile: false,
  })
  await clickButton('Inline feedback')
  await until('!!document.querySelector("dialog article .mdAlert.note")')
  assert.ok(
    await js('document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth'),
  )
  await wait(250)
  await snap('inline-mobile')
  console.log('GitHub Markdown, bot alerts, filtered HTML and mobile layout passed.')
  console.log('Keyboard triage, reminders, private notes and public import sizes passed.')
  await send('Page.navigate', { url: base + '/admin' })
  await until('!!document.querySelector(".admLogin button:enabled")')
  await js(
    'document.querySelector("input[name=username]").value="test";document.querySelector("input[name=password]").value="' +
      pass +
      '";document.querySelector(".admLogin button").click()',
  )
  await until('document.querySelector(".admList")?.innerText.includes("desktop-fixture")')
  for (const width of [1440, 390]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    })
    await wait(200)
    assert.equal(await js('document.documentElement.scrollWidth-document.documentElement.clientWidth'), 0)
    await snap('admin' + width)
  }
  await js('document.querySelector(".admBar button").click()')
  await until('!!document.querySelector(".admLogin button:enabled")')
  assert.deepEqual(errors, [])
  console.log('Desktop and mobile routes, overflow checks, drawer and persisted archive passed.')
} finally {
  ws?.close()
  chrome.kill()
  server.close()
}
