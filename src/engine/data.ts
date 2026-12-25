import ingredientData from '../data/ingredients.json'
import recipeData from '../data/recipes.json'
import type { Ingredient, Recipe } from './types'

export const INGREDIENTS = ingredientData as unknown as Ingredient[]
export const RECIPES = recipeData as unknown as Recipe[]

const ingredientById = new Map(INGREDIENTS.map((i) => [i.id, i]))
const recipeById = new Map(RECIPES.map((r) => [r.id, r]))

export const findIngredient = (id: string) => ingredientById.get(id)
export const findRecipe = (id: string) => recipeById.get(id)

export function getIngredient(id: string): Ingredient {
  const found = ingredientById.get(id)
  if (!found) throw new Error(`Unknown ingredient: ${id}`)
  return found
}

/** Every ingredient that at least one recipe can use. */
export const USED_IN_RECIPES = new Set(
  RECIPES.flatMap((r) => [
    ...r.slots.flatMap((s) => s.options.map((o) => o.ingredientId)),
    ...r.fixed.map((f) => f.ingredientId),
  ]),
)

const CUPBOARD = new Set(['oyster-sauce', 'peanut-butter', 'almonds', 'whey-protein', 'curry-powder'])

/** Fresh food can spoil soon, so it counts for "least waste". Rice, tins and staples do not. */
export function isFresh(i: Ingredient): boolean {
  return !i.staple && (i.state === 'raw' || i.state === 'as sold') && !CUPBOARD.has(i.id)
}
