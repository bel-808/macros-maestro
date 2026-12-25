import { findIngredient, findRecipe } from './engine/data'
import { isKnownAvoid } from './engine/avoid'
import { MOST_GRAMS, type FridgeItem } from './engine/fridge'
import { MACRO_KEYS } from './engine/nutrition'
import { ACTIVE_RANKINGS } from './engine/rankings'
import { checkTargets } from './engine/rules'
import type { Line, Targets } from './engine/types'
import { currentFingerprint, type CookedVersion, type Outcome } from './engine/verify'
import { entriesOf, type Entries } from './sync/merge'

export interface Meal extends CookedVersion {
  uid: string
  portions: number
}
export interface Cooked extends Outcome {
  uid: string
  date: string
}

/** Everything the app remembers. It stays in this browser unless the person signs in. */
export interface State {
  fridge: FridgeItem[]
  targets: Targets
  /** The answer to the safety question. Null until it is answered. */
  targetsAllowed: boolean | null
  hideNumbers: boolean
  avoid: string[]
  ranking: string
  meals: Meal[]
  cooked: Cooked[]
  /** True once numbers and foods to avoid have been seen. */
  setUp: boolean
  /** True on a new device whose account doesn't hold the avoid list, until the person has looked at it. */
  askAvoid: boolean
  /** What this device and the account last agreed on. Null when not signed in. */
  sync: { userId: string; email: string; base: Entries; avoid: string[] | null } | null
}

export const EMPTY: State = {
  fridge: [],
  targets: {},
  targetsAllowed: null,
  hideNumbers: false,
  avoid: [],
  ranking: ACTIVE_RANKINGS[0]!.id,
  meals: [],
  cooked: [],
  setUp: false,
  askAvoid: false,
  sync: null,
}

const KEY = 'fridge-app-v1'
export const newId = () => Math.random().toString(36).slice(2, 10)

type Raw = Record<string, unknown>
const isRaw = (x: unknown): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x)
const list = (x: unknown): Raw[] => (Array.isArray(x) ? x.filter(isRaw) : [])
const amount = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= MOST_GRAMS
const portionsOk = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 1 && (x as number) <= 20

function readVersion(raw: Raw): CookedVersion | null {
  const recipe = typeof raw.recipeId === 'string' ? findRecipe(raw.recipeId) : undefined
  if (!recipe || typeof raw.fingerprint !== 'string' || !isRaw(raw.picks)) return null
  const lines = list(raw.lines)
  if (lines.length === 0) return null
  for (const l of lines)
    if (typeof l.ingredientId !== 'string' || !findIngredient(l.ingredientId) || !amount(l.grams)) return null
  // Every pick must still be an option, or the steps could not be written out.
  for (const [slot, id] of Object.entries(raw.picks))
    if (!recipe.slots.find((s) => s.id === slot)?.options.some((o) => o.ingredientId === id)) return null
  if (recipe.slots.some((s) => s.required && !(s.id in (raw.picks as Raw)))) return null
  return {
    recipeId: recipe.id,
    fingerprint: raw.fingerprint,
    picks: raw.picks as Record<string, string>,
    lines: lines.map((l): Line => ({ ingredientId: l.ingredientId as string, grams: l.grams as number, optional: l.optional === true })),
  }
}

/**
 * Reads saved data and drops anything that no longer makes sense, such as a
 * picked meal whose recipe has changed. A food to avoid is never dropped
 * silently: an unknown one stays, and the filter then hides everything.
 */
export function readState(json: string | null): State {
  let raw: unknown
  try {
    raw = JSON.parse(json ?? 'null')
  } catch {
    return EMPTY
  }
  if (!isRaw(raw)) return EMPTY
  const saved = isRaw(raw.targets) ? raw.targets : {}
  const targets: Targets = {}
  for (const key of MACRO_KEYS) if (amount(saved[key])) targets[key] = saved[key]
  return {
    fridge: list(raw.fridge).flatMap((f) => {
      const known = typeof f.id === 'string' && findIngredient(f.id)
      if (typeof f.name !== 'string' || !amount(f.grams)) return []
      return [{ key: String(f.key ?? newId()), id: known ? known.id : null, name: known ? known.name : f.name.slice(0, 60), grams: f.grams, soon: f.soon === true }]
    }),
    targets,
    targetsAllowed: typeof raw.targetsAllowed === 'boolean' ? raw.targetsAllowed : null,
    hideNumbers: raw.hideNumbers === true,
    avoid: Array.isArray(raw.avoid) ? [...new Set(raw.avoid.filter((a): a is string => typeof a === 'string'))] : [],
    ranking: ACTIVE_RANKINGS.some((r) => r.id === raw.ranking) ? (raw.ranking as string) : EMPTY.ranking,
    meals: list(raw.meals).flatMap((m) => {
      const version = readVersion(m)
      if (!version || !portionsOk(m.portions) || version.fingerprint !== currentFingerprint(version.recipeId)) return []
      return [{ ...version, uid: String(m.uid ?? newId()), portions: m.portions }]
    }),
    cooked: list(raw.cooked).flatMap((c) => {
      const version = readVersion(c)
      if (!version || !portionsOk(c.portions) || typeof c.date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(c.date)) return []
      return [{ ...version, uid: String(c.uid ?? newId()), portions: c.portions, date: c.date, worked: typeof c.worked === 'boolean' ? c.worked : null, note: typeof c.note === 'string' ? c.note.slice(0, 300) : '' }]
    }),
    setUp: raw.setUp === true,
    askAvoid: raw.askAvoid === true,
    sync: readSync(raw.sync),
  }
}

function readSync(raw: unknown): State['sync'] {
  if (!isRaw(raw) || typeof raw.userId !== 'string') return null
  const base = readState(JSON.stringify({ ...(isRaw(raw.base) ? raw.base : {}), avoid: raw.avoid, sync: null }))
  return { userId: raw.userId, email: String(raw.email ?? ''), base: entriesOf(base), avoid: Array.isArray(raw.avoid) ? base.avoid : null }
}

/** Storage can be blocked, for example in private browsing. The app then works for one visit. */
export function loadState(): State {
  try {
    return readState(localStorage.getItem(KEY))
  } catch {
    return EMPTY
  }
}
export function saveState(state: State): boolean {
  try {
    if (state === EMPTY) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

/** The numbers to match against, or null when there are none or they may not be used. */
export function activeTargets({ targets, targetsAllowed }: State): Targets | null {
  return targetsAllowed === true && checkTargets(targets).length === 0 ? targets : null
}

export const unknownAvoid = (state: State) => state.avoid.filter((a) => !isKnownAvoid(a))

export function today(): string {
  const now = new Date()
  const two = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
}
