import { getIngredient, INGREDIENTS, RECIPES, USED_IN_RECIPES } from './data'
import { shortName } from './method'
import type { Stock } from './shopping'

export interface FridgeItem {
  key: string
  /** Null when the food is not in our list. It is kept, but no recipe can use it. */
  id: string | null
  name: string
  grams: number
  soon: boolean
}

/** Everyday words that cover several foods, or that differ from the name in the data. */
const ALSO: Record<string, string[]> = {
  noodle: ['rice-vermicelli', 'soba'],
  beancurd: ['firm-tofu', 'silken-tofu'],
  yogurt: ['greek-yoghurt'],
  broth: [],
  spaghetti: ['pasta'],
  oil: ['cooking-oil'],
}

const singular = (word: string) =>
  word.replace(/ies$/, 'y').replace(/oes$/, 'o').replace(/([^s])s$/, '$1')
const words = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim().split(' ').filter(Boolean).map(singular)

const names = INGREDIENTS.map((i) => ({
  id: i.id,
  exact: new Set([i.name, shortName(i.id), i.id, ...i.aliases].map((n) => words(n).join(' '))),
  all: new Set([i.name, i.id, ...i.aliases].flatMap(words)),
}))

/** Foods that a typed name could mean. One result is certain; several need a choice. */
export function findFoods(name: string): string[] {
  const typed = words(name)
  if (typed.length === 0) return []
  const text = typed.join(' ')
  const exact = names.filter((n) => n.exact.has(text)).map((n) => n.id)
  if (exact.length > 0) return exact
  if (ALSO[text]) return ALSO[text]
  const partly = names.filter((n) => typed.every((w) => n.all.has(w))).map((n) => n.id)
  const useful = partly.filter((id) => USED_IN_RECIPES.has(id))
  return useful.length > 0 ? useful : partly
}

export interface Typed {
  name: string
  foods: string[]
  /** Undefined when no amount was typed. */
  grams?: number
  pieces?: number
}

/** Reads "300 g chicken breast, 4 eggs, spinach 200g". */
export function readTyped(text: string): Typed[] {
  return text
    .split(/[,;\n]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const found = /^(\d+(?:\.\d+)?)\s*(kg|g|grams?|x|pcs?)?\s+(.+)$/i.exec(part)
      const end = /^(.+?)\s+(\d+(?:\.\d+)?)\s*(kg|g|grams?|x|pcs?)?$/i.exec(part)
      const glued = /^(\d+(?:\.\d+)?)(kg|g)\s*(.+)$/i.exec(part)
      const [amount, unit, name] = found
        ? [found[1]!, found[2], found[3]!]
        : glued
          ? [glued[1]!, glued[2], glued[3]!]
          : end
            ? [end[2]!, end[3], end[1]!]
            : [undefined, undefined, part]
      const typed: Typed = { name: name.trim(), foods: findFoods(name) }
      if (amount === undefined || Number(amount) <= 0) return typed
      if (/^kg$/i.test(unit ?? '')) return { ...typed, grams: Number(amount) * 1000 }
      if (/^g/i.test(unit ?? '')) return { ...typed, grams: Number(amount) }
      return { ...typed, pieces: Number(amount) }
    })
}

const usual = new Map<string, number>()
for (const recipe of RECIPES)
  for (const a of [...recipe.slots.flatMap((s) => s.options), ...recipe.fixed])
    usual.set(a.ingredientId, Math.max(usual.get(a.ingredientId) ?? 0, a.grams))

/** How much one tap on plus or minus changes the amount. */
export const stepFor = (id: string) => getIngredient(id).gramsPerPiece ?? ((usual.get(id) ?? 50) >= 50 ? 50 : 10)

/** A starting amount of about two portions, for the person to correct. */
export function defaultGrams(id: string): number {
  const piece = getIngredient(id).gramsPerPiece
  if (piece) return piece * 4
  const step = stepFor(id)
  return Math.ceil(((usual.get(id) ?? 100) * 2) / step) * step
}

export const MOST_GRAMS = 10_000

export function gramsOf(id: string, t: Typed): number {
  const piece = getIngredient(id).gramsPerPiece
  const grams = t.grams ?? (t.pieces === undefined ? undefined : piece ? t.pieces * piece : undefined)
  return Math.min(MOST_GRAMS, grams ?? defaultGrams(id))
}

export const stockOf = (fridge: FridgeItem[]): Stock =>
  fridge.reduce((stock, { id, grams }) => {
    if (id && grams > 0) stock.set(id, (stock.get(id) ?? 0) + grams)
    return stock
  }, new Map<string, number>())
export const soonOf = (fridge: FridgeItem[]) =>
  new Set(fridge.flatMap((f) => (f.id && f.soon && f.grams > 0 ? [f.id] : [])))

/** Puts new amounts back into the list. Food that is used up leaves it. */
export const withStock = (fridge: FridgeItem[], left: Stock): FridgeItem[] =>
  fridge.flatMap((f) => (f.id === null ? [f] : left.has(f.id) ? [{ ...f, grams: left.get(f.id)! }] : []))
