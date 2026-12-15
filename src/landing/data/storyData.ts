import { seed } from '../../demo'
import type { Item } from '../../types'

const baseEpoch = Date.UTC(2026, 11, 16, 2, 0, 0)
const allSeed = seed(baseEpoch)

// Anchor PR (demo0): vercel/next.js #72841 — Changes requested
// CI failure (demo1): facebook/react #31502 — CI failing
// Waiting on maintainer (demo5): supabase/supabase #31967 — Review required
// Merged (demo21): nodejs/node #56146 — Merged
const storyIndices = [0, 1, 5, 21]

export function getInitialStoryItems(): Item[] {
  return storyIndices.map((idx) => {
    const item = allSeed[idx]
    return {
      ...item,
      events: item.events ? item.events.map((e) => ({ ...e })) : [],
    }
  })
}

export const anchorItem = allSeed[0]
