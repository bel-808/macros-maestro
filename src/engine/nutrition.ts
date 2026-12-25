import { getIngredient } from './data'
import type { Line, MacroKey, Macros } from './types'

export const MACRO_KEYS: MacroKey[] = ['kcal', 'protein', 'carbs', 'fat']

/** Adds up a meal from grams. Unrounded: only `display` rounds. */
export function macrosOf(lines: Pick<Line, 'ingredientId' | 'grams'>[]): Macros {
  const total: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  for (const { ingredientId, grams } of lines) {
    const per100g = getIngredient(ingredientId).per100g
    for (const key of MACRO_KEYS) total[key] += (per100g[key] * grams) / 100
  }
  return total
}

/** Calories to the nearest 10, macros to the nearest gram. */
export function display(m: Macros): Macros {
  return {
    kcal: Math.round(m.kcal / 10) * 10,
    protein: Math.round(m.protein),
    carbs: Math.round(m.carbs),
    fat: Math.round(m.fat),
  }
}
