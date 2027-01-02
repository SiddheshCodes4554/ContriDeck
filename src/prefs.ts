import type { Prefs } from './types'

type Check = (v: unknown) => boolean
/** Answers the part of a value that can be used, or undefined when nothing of it can. */
type Reader = (v: unknown) => unknown

const isText: Check = (v) => typeof v === 'string',
  isNumber: Check = (v) => typeof v === 'number',
  isBoolean: Check = (v) => typeof v === 'boolean',
  /** Text that `new Date` can read. */
  isTime: Check = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v)),
  isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v),
  listOf =
    (check: Check): Check =>
    (v) =>
      Array.isArray(v) && v.every(check),
  recordOf =
    (check: Check): Check =>
    (v) =>
      isObject(v) && Object.values(v).every(check),
  /** An object with all the `required` fields, whose `optional` ones are right when they are there. */
  shape =
    (required: Record<string, Check>, optional: Record<string, Check> = {}): Check =>
    (v) =>
      isObject(v) &&
      Object.entries(required).every(([field, check]) => check(v[field])) &&
      Object.entries(optional).every(([field, check]) => v[field] === undefined || v[field] === null || check(v[field])),
  texts = (...fields: string[]) => Object.fromEntries(fields.map((field) => [field, isText]))

const isOrg = shape(
    texts('name', 'repos', 'stage', 'status'),
    texts('evidence', 'fit', 'ideas', 'community', 'interactions', 'proposal'),
  ),
  isDate: Check = (v) => listOf(isText)(v) && (v as string[]).length > 1,
  /** What a conversation and an event share. Only a conversation must have an id. */
  message = texts('actor', 'at', 'text', 'url'),
  messageExtras: Record<string, Check> = {
    ...texts('revision', 'decision', 'commit', 'path'),
    bot: isBoolean,
    resolved: isBoolean,
    outdated: isBoolean,
    line: isNumber,
    count: isNumber,
    reply: shape(texts('actor', 'text', 'url')),
  },
  isEvent = shape(message, { id: isText, ...messageExtras }),
  isConversation = shape({ id: isText, ...message }, messageExtras),
  itemFields = { ...texts('id', 'repo', 'url', 'title', 'type', 'created', 'updated', 'state'), number: isNumber },
  isItem = shape(itemFields, {
    ...texts('review', 'ci', 'merge', 'body', 'mergedAt', 'sha', 'language', 'author'),
    threads: isNumber,
    labels: listOf(isText),
    events: listOf(isEvent),
    conversations: listOf(isConversation),
    checks: listOf(shape(texts('name', 'state'))),
  }),
  metaFields: Record<string, Check> = {
    ...texts('note', 'priority', 'read', 'archive', 'snooze', 'stage', 'dismissedAt'),
    due: isTime,
    addressed: recordOf(isText),
    followLog: listOf(isText),
    beforeLog: shape({}, { due: isTime, ...texts('dismissedAt') }),
  }

const only =
    (check: Check): Reader =>
    (v) =>
      check(v) ? v : undefined,
  /** Keeps the entries that `read` can use. */
  list =
    (read: Reader): Reader =>
    (v) => {
      if (!Array.isArray(v)) return
      const kept = v.map(read).filter((entry) => entry !== undefined)
      return kept.length || !v.length ? kept : undefined
    },
  record =
    (read: Reader): Reader =>
    (v) => {
      if (!isObject(v)) return
      const all = Object.entries(v),
        kept = all.map(([name, entry]) => [name, read(entry)]).filter(([, entry]) => entry !== undefined)
      return kept.length || !all.length ? Object.fromEntries(kept) : undefined
    },
  /** Leaves out the fields that fail their check. */
  fields =
    (checks: Record<string, Check>): Reader =>
    (v) =>
      isObject(v)
        ? Object.fromEntries(
            Object.entries(v).filter(([name, value]) => !Object.hasOwn(checks, name) || checks[name](value)),
          )
        : undefined

// The pages take a missing field for unknown, but not a null one.
const item: Reader = (v) =>
    isItem(v) ? Object.fromEntries(Object.entries(v as object).filter(([, value]) => value !== null)) : undefined,
  goal: Reader = (v) =>
    isObject(v) && isText(v.title) && isText(v.date) ? { ...v, done: v.done === true } : undefined

const program: Reader = (v) =>
    isObject(v) && isText(v.name) && Array.isArray(v.orgs) && Array.isArray(v.dates)
      ? { ...v, orgs: v.orgs.filter(isOrg), dates: v.dates.filter(isDate) }
      : undefined,
  journey: Reader = (v) => {
    if (!isObject(v)) return
    const { programs: stored, active, ...rest } = v,
      programs = list(program)(stored) as unknown[] | undefined,
      // Without programs the page has one of its own.
      count = programs?.length ?? 1,
      isSame = stored === undefined || (Array.isArray(stored) && stored.length === programs?.length)
    return {
      ...(fields({ bio: isText, featured: recordOf(isText) })(rest) as object),
      ...(programs?.length ? { programs } : {}),
      // An index, which is wrong once a program is left out.
      ...(isSame && Number.isInteger(active) && (active as number) >= 0 && (active as number) < count ? { active } : {}),
    }
  }

const readers: Record<keyof Prefs, Reader> = {
  intervals: record(only(isNumber)),
  theme: only(isText),
  meta: record(fields(metaFields)),
  follow: list(only(isText)),
  organizationWatchlist: list(only(isText)),
  views: list(only(shape(texts('name', 'url')))),
  saved: list(item),
  goals: list(goal),
  journey,
  layout: only(isText),
  shortcuts: only((v) => typeof v === 'boolean'),
  goal: only(isText),
  collapsed: only((v) => typeof v === 'boolean'),
  ideas: list(item),
  columns: list(only(isText)),
}

/** Reads preferences saved in the browser. What is not valid is left out, and everything else is kept. */
export function readPrefs(text: string | null): Prefs {
  let stored: unknown
  try {
    stored = JSON.parse(text || '{}')
  } catch {
    return {}
  }
  if (!isObject(stored)) return {}
  return Object.fromEntries(
    Object.entries(stored)
      .map(([name, value]) => [name, Object.hasOwn(readers, name) ? readers[name as keyof Prefs](value) : value])
      .filter(([, value]) => value !== undefined),
  )
}
