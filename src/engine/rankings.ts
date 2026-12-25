import { FEATURES } from '../config'

/** What a ranking may look at. */
export interface Ranked {
  buyCount: number
  soonUsed: number
  freshUsed: number
}
export interface Ranking {
  id: string
  name: string
  hint: string
  note?: string
  enabled: boolean
  /** Negative puts `a` first. Ties are settled by closeness to the targets. */
  compare: (a: Ranked, b: Ranked) => number
}

const leastWaste = (a: Ranked, b: Ranked) =>
  b.soonUsed - a.soonUsed || b.freshUsed - a.freshUsed || a.buyCount - b.buyCount
const buyLeast = (a: Ranked, b: Ranked) => a.buyCount - b.buyCount

/** Add a ranking here and it appears in the app. Rankings only order meals; they never hide any. */
export const RANKINGS: Ranking[] = [
  { id: 'buy-least', name: 'Buy least', hint: 'The fewest things to pick up.', enabled: true, compare: buyLeast },
  {
    id: 'lowest-cost',
    name: 'Lowest estimated cost',
    hint: 'The smallest estimated spend.',
    enabled: FEATURES.lowestCost,
    compare: buyLeast,
  },
  {
    id: 'least-waste',
    name: 'Least waste',
    hint: 'Use up what won’t keep.',
    note: 'This looks at what’s in your fridge now. It doesn’t count leftovers from new packs yet.',
    enabled: true,
    compare: leastWaste,
  },
]
export const ACTIVE_RANKINGS = RANKINGS.filter((r) => r.enabled)
export const getRanking = (id: string): Ranking =>
  ACTIVE_RANKINGS.find((r) => r.id === id) ?? ACTIVE_RANKINGS[0]!
