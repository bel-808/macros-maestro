import { findIngredient, INGREDIENTS, USED_IN_RECIPES } from './data'
import type { Ingredient } from './types'

/*
 * Foods to avoid. This is a hard filter that runs before any matching.
 * It fails closed: an ingredient that is missing, or whose allergens nobody
 * has checked, is treated as containing everything.
 */

interface AvoidGroup {
  id: string
  label: string
  has: (i: Ingredient) => boolean
}

const allergen = (tag: string, label: string): AvoidGroup => ({
  id: tag,
  label,
  has: (i) => i.allergens!.includes(tag),
})
const diet = (tag: string, label: string): AvoidGroup => ({
  id: `diet:${tag}`,
  label,
  has: (i) => i.dietTags.includes(tag),
})
const BEEF = new Set(['lean-beef', 'lean-minced-beef'])

export const AVOID_GROUPS: AvoidGroup[] = [
  allergen('egg', 'Eggs'),
  allergen('milk', 'Milk'),
  allergen('soy', 'Soy'),
  allergen('gluten', 'Gluten'),
  allergen('fish', 'Fish'),
  allergen('crustacean', 'Prawns, crab'),
  allergen('mollusc', 'Molluscs, oyster'),
  allergen('peanut', 'Peanuts'),
  allergen('tree-nut', 'Tree nuts'),
  allergen('sesame', 'Sesame'),
  allergen('sulphite', 'Sulphites'),
  diet('pork', 'Pork'),
  { id: 'beef', label: 'Beef', has: (i) => BEEF.has(i.id) },
  diet('meat', 'All meat'),
  diet('seafood', 'All seafood'),
]
const groupById = new Map(AVOID_GROUPS.map((g) => [g.id, g]))

/** Single ingredients are stored with this prefix, next to the groups. */
const ONE = 'food:'
export const avoidOne = (ingredientId: string) => ONE + ingredientId

/** Single foods worth offering: only those that a recipe could put on the plate. */
export const AVOIDABLE_FOODS = INGREDIENTS.filter((i) => USED_IN_RECIPES.has(i.id)).sort((a, b) =>
  a.name.localeCompare(b.name),
)

export const isKnownAvoid = (id: string) =>
  groupById.has(id) || (id.startsWith(ONE) && findIngredient(id.slice(ONE.length)) !== undefined)

export function avoidLabel(id: string): string {
  return groupById.get(id)?.label ?? findIngredient(id.slice(ONE.length))?.name ?? id
}

export function isAvoided(
  ingredientId: string,
  avoid: readonly string[],
  lookUp: (id: string) => Ingredient | undefined = findIngredient,
): boolean {
  if (avoid.length === 0) return false
  const ingredient = lookUp(ingredientId)
  if (!ingredient || !Array.isArray(ingredient.allergens)) return true
  return avoid.some((id) => {
    if (id.startsWith(ONE)) return id.slice(ONE.length) === ingredientId
    const group = groupById.get(id)
    // An avoid setting we no longer recognise must not silently stop working.
    return group ? group.has(ingredient) : true
  })
}
