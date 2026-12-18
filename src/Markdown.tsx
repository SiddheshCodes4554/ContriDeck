import { createElement, memo, useMemo, type ReactNode } from 'react'
import { marked } from 'marked'
import { CircleAlert, Info, Lightbulb, OctagonAlert, TriangleAlert } from 'lucide-react'
import './markdown.css'

const allowed = new Set([
  'p',
  'br',
  'hr',
  'strong',
  'em',
  'b',
  'i',
  'del',
  's',
  'ins',
  'mark',
  'kbd',
  'sup',
  'sub',
  'pre',
  'code',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'blockquote',
  'details',
  'summary',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'caption',
  'div',
  'span',
  'dl',
  'dt',
  'dd',
])
const omit = new Set([
  'script',
  'style',
  'template',
  'iframe',
  'svg',
  'math',
  'object',
  'embed',
  'noscript',
  'video',
  'audio',
  'source',
  'button',
  'textarea',
])
const alerts = {
  note: Info,
  tip: Lightbulb,
  important: CircleAlert,
  warning: TriangleAlert,
  caution: OctagonAlert,
}

function linkUrl(value: string | null, repo: string) {
  if (!value?.trim()) return
  try {
    const url = new URL(value, 'https://github.com/' + repo + '/')
    if (['https:', 'http:', 'mailto:'].includes(url.protocol)) return url.href
  } catch {
    /* Keep the visible label for invalid links. */
  }
}

// Parse in an inert template. Never mount the parsed nodes or forward arbitrary
// attributes. Images become labels or links so opening a comment loads no trackers.
function render(body: string, repo: string) {
  const template = document.createElement('template')
  template.innerHTML = marked.parse(body, { async: false, gfm: true, breaks: true })
  function visit(node: ChildNode, key: number, depth = 0): ReactNode {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent
    if (node.nodeType !== Node.ELEMENT_NODE) return null
    const el = node as HTMLElement
    const tag = el.localName
    if (omit.has(tag)) return null
    if (depth > 60) return el.textContent
    if (tag === 'input')
      return el.getAttribute('type') === 'checkbox' ? (
        <input key={key} type="checkbox" checked={el.hasAttribute('checked')} disabled />
      ) : null
    if (tag === 'img') {
      const label = el.getAttribute('alt')?.trim() || 'View image'
      const href = linkUrl(el.getAttribute('src'), repo)
      return href && !el.closest('a') ? (
        <a key={key} href={href} target="_blank" rel="noreferrer">
          {label}
        </a>
      ) : (
        label
      )
    }
    const children = () => Array.from(el.childNodes, (n, i) => visit(n, i, depth + 1))
    if (tag === 'a') {
      const href = linkUrl(el.getAttribute('href'), repo)
      return href ? (
        <a key={key} href={href} target="_blank" rel="noreferrer">
          {children()}
        </a>
      ) : (
        children()
      )
    }
    if (tag === 'blockquote') {
      const first = el.firstElementChild
      const marker = first?.firstChild
      const match =
        marker?.nodeType === Node.TEXT_NODE &&
        marker.textContent?.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/i)
      if (match && first && marker) {
        const kind = match[1].toLowerCase() as keyof typeof alerts
        const Icon = alerts[kind]
        marker.remove()
        if (first.firstChild?.nodeName === 'BR') first.firstChild.remove()
        if (!first.childNodes.length) first.remove()
        return (
          <div key={key} className={'mdAlert ' + kind}>
            <div className="mdLabel">
              <Icon />
              {kind}
            </div>
            {children()}
          </div>
        )
      }
    }
    if (!allowed.has(tag)) return children()
    if (tag === 'table')
      return (
        <div key={key} className="mdScroll" tabIndex={0}>
          <table>{children()}</table>
        </div>
      )
    if (tag === 'pre')
      return (
        <pre key={key} tabIndex={0}>
          {children()}
        </pre>
      )
    if (tag === 'hr' || tag === 'br') return createElement(tag, { key })
    if (tag === 'ol')
      return (
        <ol key={key} start={(el as HTMLOListElement).start}>
          {children()}
        </ol>
      )
    if (tag === 'details')
      return (
        <details key={key} open={el.hasAttribute('open')}>
          {children()}
        </details>
      )
    return createElement(tag, { key }, children())
  }
  return Array.from(template.content.childNodes, (node, i) => visit(node, i))
}

export default memo(function Markdown({ body, repo }: { body: string; repo: string }) {
  const content = useMemo(() => {
    try {
      return render(body, repo)
    } catch {
      return <pre>{body}</pre>
    }
  }, [body, repo])
  return <div className="cdMarkdown">{content}</div>
})
