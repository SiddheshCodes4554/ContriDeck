import type { Prefs } from './types'

const isText = (v: unknown) => typeof v === 'string',
  isFlag = (v: unknown) => typeof v === 'boolean',
  isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v),
  listOf = (check: (v: unknown) => boolean) => (v: unknown) => Array.isArray(v) && v.every(check),
  recordOf = (check: (v: unknown) => boolean) => (v: unknown) => isObject(v) && Object.values(v).every(check),
  shape =
    (...fields: string[]) =>
    (v: unknown) =>
      isObject(v) && fields.every((field) => isText(v[field])),
  isProgram = (v: unknown) =>
    isObject(v) && isText(v.name) && listOf(isObject)(v.orgs) && listOf(listOf(isText))(v.dates),
  isItem = shape('id', 'repo', 'url', 'title', 'type', 'created', 'updated', 'state')

const valid: Record<keyof Prefs, (v: unknown) => boolean> = {
  intervals: recordOf((v) => typeof v === 'number'),
  theme: isText,
  meta: recordOf(isObject),
  follow: listOf(isText),
  organizationWatchlist: listOf(isText),
  views: listOf(shape('name', 'url')),
  saved: listOf(isItem),
  goals: listOf(shape('title', 'date')),
  journey: (v) => isObject(v) && (v.programs === undefined || listOf(isProgram)(v.programs)),
  layout: isText,
  shortcuts: isFlag,
  goal: isText,
  collapsed: isFlag,
  ideas: listOf(isItem),
  columns: listOf(isText),
}

/** Reads preferences saved in the browser. Anything that is not valid is left out, so its default applies. */
export function readPrefs(text: string | null): Prefs {
  let stored: unknown
  try {
    stored = JSON.parse(text || '{}')
  } catch {
    return {}
  }
  if (!isObject(stored)) return {}
  return Object.fromEntries(
    Object.entries(stored).filter(([name, value]) => !Object.hasOwn(valid, name) || valid[name as keyof Prefs](value)),
  )
}
