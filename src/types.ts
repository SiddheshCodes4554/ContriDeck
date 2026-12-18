export type Conversation = {
  id: string
  actor: string
  at: string
  text: string
  url: string
  bot?: boolean
  revision?: string
  decision?: string
  commit?: string
  path?: string
  line?: number
  resolved?: boolean
  outdated?: boolean
  count?: number
  reply?: { actor: string; text: string; url: string }
}
export type Item = {
  id: string
  repo: string
  number: number
  url: string
  title: string
  type: 'pr' | 'issue'
  created: string
  updated: string
  state: 'OPEN' | 'DRAFT' | 'CLOSED' | 'MERGED' | 'UNKNOWN'
  review?: string
  ci?: string
  merge?: string
  threads?: number
  assigned?: boolean
  labels?: string[]
  body?: string
  mergedAt?: string
  events?: (Omit<Conversation, 'id'> & { id?: string })[]
  conversations?: Conversation[]
  partialThreads?: boolean
  sha?: string
  checks?: { name: string; state: string }[]
  language?: string
  author?: string
}
export type Meta = {
  note?: string
  priority?: string
  read?: string
  pin?: boolean
  archive?: string
  snooze?: string
  due?: string
  stage?: string
  addressed?: Record<string, string | undefined>
  followLog?: string[]
  beforeLog?: { due?: string; dismissedAt?: string }
  dismissedAt?: string
}
export type Prefs = {
  intervals?: Record<string, number>
  theme?: string
  meta?: Record<string, Meta>
  follow?: string[]
  views?: { name: string; url: string }[]
  saved?: Item[]
  goals?: { title: string; date: string; done: boolean }[]
  journey?: unknown
  layout?: string
  shortcuts?: boolean
  goal?: string
  collapsed?: boolean
  ideas?: Item[]
  columns?: string[]
}
export type Props = {
  search?: string
  items: Item[]
  prefs: Prefs
  save: (patch: Partial<Prefs>) => void
  go: (url: string) => void
  open: (item: Item) => void
  demo: boolean
  login: string
  page: string
}
