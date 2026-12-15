import type { Item } from './src/types'
export function syncGithub(opts: { login: string }): Promise<{ items: Item[]; warning?: string }>
export function discover(opts: { query: string }): Promise<Item[]>
