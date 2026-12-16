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
  events?: { at: string; actor: string; text: string; url: string }[]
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
}
export type Prefs = {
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
