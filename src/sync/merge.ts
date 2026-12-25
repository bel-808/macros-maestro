import { isAvoided } from '../engine/avoid'
import type { State } from '../state'

/**
 * What is saved to an account. The answer to the safety question and the
 * "hide numbers" setting are left out on purpose: they never leave the device.
 */
export type Entries = Pick<State, 'fridge' | 'targets' | 'ranking' | 'meals' | 'cooked' | 'setUp'>

const MOST_COOKED = 200
export const entriesOf = ({ fridge, targets, ranking, meals, cooked, setUp }: Entries): Entries => ({
  fridge, targets, ranking, meals, cooked: cooked.slice(-MOST_COOKED), setUp,
})

/** Compares by content. The database does not keep the order of an object's keys. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const [x, y] = [a as Record<string, unknown>, b as Record<string, unknown>]
  const keys = Object.keys(x).filter((k) => x[k] !== undefined)
  return keys.length === Object.keys(y).filter((k) => y[k] !== undefined).length && keys.every((k) => same(x[k], y[k]))
}

/** Takes the side that changed since `base`. If both did, this device wins. */
const pick = <T>(base: T, mine: T, theirs: T): T => (same(mine, base) ? theirs : mine)

function mergeList<T>(base: T[], mine: T[], theirs: T[], keyOf: (item: T) => string): T[] {
  const index = (list: T[]) => new Map(list.map((item) => [keyOf(item), item]))
  const [b, m, t] = [index(base), index(mine), index(theirs)]
  return [...new Set([...m.keys(), ...t.keys()])].flatMap((key) => pick(b.get(key), m.get(key), t.get(key)) ?? [])
}

export const mergeAvoid = (base: string[], mine: string[], theirs: string[]) => mergeList(base, mine, theirs, (a) => a)

/**
 * Combines two devices, given what they last agreed on. With an empty `base`,
 * as on a first sign-in, nothing from either side is lost.
 */
export function mergeEntries(base: Entries, mine: Entries, theirs: Entries): Entries {
  const targets: Entries['targets'] = {}
  // One number alone could clash with the other three, so targets move together.
  Object.assign(targets, Object.keys(mine.targets).length === 0 && Object.keys(base.targets).length === 0
    ? theirs.targets
    : pick(base.targets, mine.targets, theirs.targets))
  return {
    fridge: mergeList(base.fridge, mine.fridge, theirs.fridge, (f) => f.id ?? f.name.toLowerCase()),
    targets,
    ranking: pick(base.ranking, mine.ranking, theirs.ranking),
    meals: mergeList(base.meals, mine.meals, theirs.meals, (m) => m.uid),
    cooked: mergeList(base.cooked, mine.cooked, theirs.cooked, (c) => c.uid).sort((a, b) => a.date.localeCompare(b.date)),
    setUp: pick(base.setUp, mine.setUp, theirs.setUp),
  }
}

/** A meal picked earlier, or on another device, must not slip past the avoid list. */
export const withoutAvoided = <T extends Pick<State, 'meals' | 'avoid'>>(state: T): T => {
  const meals = state.meals.filter((m) => !m.lines.some((l) => isAvoided(l.ingredientId, state.avoid)))
  return meals.length === state.meals.length ? state : { ...state, meals }
}
