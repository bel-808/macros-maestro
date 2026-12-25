import { isAvoided } from './avoid'
import { getIngredient, isFresh, RECIPES } from './data'
import { misses, type Miss } from './rules'
import { getRanking, type Ranked } from './rankings'
import { shoppingList, useUp, type MealNeed, type Stock, type ToBuy } from './shopping'
import { solve, type Part, type Portion } from './solve'
import type { Macros, Recipe, SlotOption, Targets, Version } from './types'

export interface Request {
  stock: Stock
  /** Ingredients the person marked "use soon". */
  soon: ReadonlySet<string>
  /** Null when the person has no targets. They get usual amounts instead. */
  targets: Targets | null
  avoid: readonly string[]
  ranking: string
  /** Meals already picked. They use up the fridge first. */
  picked?: MealNeed[]
}
export interface Suggestion extends Version, Ranked {
  macros: Macros
  matched: boolean
  misses: Miss[]
  buy: ToBuy[]
  soonIds: string[]
  score: number
}
export interface Result {
  matches: Suggestion[]
  /** Near misses, closest first. Filled only when there are few matches. */
  closest: Suggestion[]
  /** True when foods to avoid leave no recipe at all. */
  nothingLeft: boolean
}

const MOST_PER_RECIPE = 2
const MOST_MATCHES = 10
const ENOUGH_MATCHES = 3
const MOST_CLOSEST = 4

/** Every way to fill a recipe's slots without a food the person avoids. */
export function versionsOf(recipe: Recipe, avoid: readonly string[]): Map<string, SlotOption>[] {
  const blocked = (id: string) => isAvoided(id, avoid)
  if (recipe.fixed.some((f) => !f.optional && blocked(f.ingredientId))) return []
  let versions: Map<string, SlotOption>[] = [new Map()]
  for (const slot of recipe.slots) {
    const options = slot.options.filter((o) => !blocked(o.ingredientId))
    versions = versions.flatMap((v) => [
      ...(slot.required ? [] : [v]),
      ...options.map((o) => new Map(v).set(slot.id, o)),
    ])
  }
  return versions
}

/** Subsets of `items`, smallest first. */
function subsets<T>(items: T[]): T[][] {
  return items
    .reduce<T[][]>((all, item) => all.flatMap((s) => [s, [...s, item]]), [[]])
    .sort((a, b) => a.length - b.length)
}

export function suggest(request: Request): Result {
  const { stock, soon, targets, avoid, picked = [] } = request
  const left = useUp(stock, picked)
  const alreadyBuying = new Set(shoppingList(picked, stock).map((b) => b.ingredientId))
  const found: Suggestion[] = []

  for (const recipe of RECIPES) {
    for (const version of versionsOf(recipe, avoid)) {
      const parts: Part[] = [...version.values()].map((o) => ({ ...o, optional: false }))
      for (const f of recipe.fixed) {
        // Optional basics such as garlic go in only when they are at home.
        if (f.optional && ((left.get(f.ingredientId) ?? 0) < f.grams || isAvoided(f.ingredientId, avoid))) continue
        parts.push(f)
      }
      const portion = fewestToBuy(parts, targets, left, alreadyBuying)
      found.push(describe(recipe, version, portion))
    }
  }

  function describe(recipe: Recipe, version: Map<string, SlotOption>, portion: Portion): Suggestion {
    const buy = shoppingList([{ lines: portion.lines, portions: 1 }], left)
    const used = portion.lines.map((l) => l.ingredientId).filter((id) => (left.get(id) ?? 0) > 0)
    const soonIds = used.filter((id) => soon.has(id))
    return {
      recipeId: recipe.id,
      picks: Object.fromEntries([...version].map(([slot, o]) => [slot, o.ingredientId])),
      lines: portion.lines,
      macros: portion.macros,
      matched: portion.matched,
      misses: targets ? misses(portion.macros, targets) : [],
      score: portion.score,
      buy,
      buyCount: buy.filter((b) => !alreadyBuying.has(b.ingredientId)).length,
      soonIds,
      soonUsed: soonIds.length,
      freshUsed: used.filter((id) => !soon.has(id) && isFresh(getIngredient(id))).length,
    }
  }

  const { compare } = getRanking(request.ranking)
  const byChoice = (a: Suggestion, b: Suggestion) =>
    compare(a, b) || b.soonUsed - a.soonUsed || b.freshUsed - a.freshUsed || a.score - b.score
  const matches = varied(found.filter((s) => s.matched).sort(byChoice)).slice(0, MOST_MATCHES)
  const closest =
    matches.length < ENOUGH_MATCHES
      ? varied(found.filter((s) => !s.matched).sort((a, b) => a.score - b.score || byChoice(a, b))).slice(0, MOST_CLOSEST)
      : []
  return { matches, closest, nothingLeft: found.length === 0 }
}

/**
 * Finds amounts that fit the targets while buying as few things as possible.
 * An ingredient that is at home, but not in the largest amount, can either
 * stay within what is there or go on the shopping list.
 */
function fewestToBuy(parts: Part[], targets: Targets | null, left: Stock, buying: ReadonlySet<string>): Portion {
  const caps = parts.map((p) => {
    if (getIngredient(p.ingredientId).staple || buying.has(p.ingredientId)) return undefined
    const have = left.get(p.ingredientId) ?? 0
    return have >= p.minGrams && have < p.maxGrams ? have : undefined
  })
  const limited = caps.flatMap((cap, i) => (cap === undefined ? [] : [i]))
  const unlimited = solve(parts, targets)
  const enough = parts.every((_, i) => unlimited.lines[i]!.grams <= (caps[i] ?? Infinity))
  if (enough || !unlimited.matched) return unlimited
  for (const topUp of subsets(limited)) {
    if (topUp.length === limited.length) break
    const portion = solve(parts, targets, caps.map((cap, i) => (topUp.includes(i) ? undefined : cap)))
    if (portion.matched) return portion
  }
  return unlimited
}

/** Stops one flexible recipe from filling the whole list with near copies of itself. */
function varied(sorted: Suggestion[]): Suggestion[] {
  const perRecipe = new Map<string, Set<string>>()
  return sorted.filter((s) => {
    const seen = perRecipe.get(s.recipeId) ?? new Set()
    const main = s.picks.protein ?? s.picks.egg ?? ''
    if (seen.has(main) || seen.size >= MOST_PER_RECIPE) return false
    perRecipe.set(s.recipeId, seen.add(main))
    return true
  })
}
