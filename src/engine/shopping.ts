import { getIngredient } from './data'
import type { Line } from './types'

/** Grams at home, by ingredient id. */
export type Stock = ReadonlyMap<string, number>

export interface MealNeed {
  lines: Line[]
  portions: number
}
export interface ToBuy {
  ingredientId: string
  /** What is missing, in edible weight. */
  grams: number
  /** What is already at home and will be used too. */
  have: number
}

function addUp(meals: MealNeed[], include: (l: Line) => boolean): Map<string, number> {
  const need = new Map<string, number>()
  for (const { lines, portions } of meals)
    for (const line of lines)
      if (include(line))
        need.set(line.ingredientId, (need.get(line.ingredientId) ?? 0) + line.grams * portions)
  return need
}

/** One list for all meals. Needs are added up first, so nothing at home is counted twice. */
export function shoppingList(meals: MealNeed[], stock: Stock): ToBuy[] {
  const list: ToBuy[] = []
  for (const [ingredientId, grams] of addUp(meals, (l) => !l.optional)) {
    if (getIngredient(ingredientId).staple) continue
    const have = stock.get(ingredientId) ?? 0
    if (grams > have) list.push({ ingredientId, grams: grams - have, have })
  }
  return list
}

/** Staples that the meals use, so people can check the cupboard. */
export function staplesNeeded(meals: MealNeed[]): string[] {
  return [...addUp(meals, () => true).keys()].filter((id) => getIngredient(id).staple)
}

/** What is left at home after cooking these meals. */
export function useUp(stock: Stock, meals: MealNeed[]): Map<string, number> {
  const left = new Map(stock)
  for (const [id, grams] of addUp(meals, () => true)) {
    const have = left.get(id)
    if (have === undefined) continue
    if (have > grams) left.set(id, have - grams)
    else left.delete(id)
  }
  return left
}
