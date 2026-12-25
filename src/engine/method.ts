import { getIngredient } from './data'
import type { Recipe, SlotOption, Version } from './types'

/** "Chicken breast, skinless" and "Firm tofu (tau kwa)" become "Chicken breast" and "Firm tofu". */
export const shortName = (id: string) => getIngredient(id).name.replace(/(, | \().*$/, '')

/** The short name inside a sentence. "French beans" and "Greek yoghurt" keep their capital. */
export const inSentence = (id: string) => {
  const name = shortName(id)
  return /^(French|Greek) /.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1)
}

function optionFor(recipe: Recipe, slotId: string, picks: Version['picks']): SlotOption | undefined {
  return recipe.slots
    .find((s) => s.id === slotId)
    ?.options.find((o) => o.ingredientId === picks[slotId])
}

function fill(text: string, recipe: Recipe, picks: Version['picks']): string {
  return text.replace(/\{([\w-]+)(?:\.([\w-]+))?\}/g, (token, slotId: string, key?: string) => {
    const option = optionFor(recipe, slotId, picks)
    const value = option && (key ? option.vars[key] : inSentence(option.ingredientId))
    if (value === undefined) throw new Error(`${recipe.id}: cannot fill ${token}`)
    return value
  })
}

const samePicks = (a: Version['picks'], b: Version['picks']) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])].every((slot) => a[slot] === b[slot])

/** Which of the chef's named meals this is, or -1 when something was swapped. */
export const starterIndex = (recipe: Recipe, picks: Version['picks']) =>
  recipe.starters.findIndex((s) => samePicks(s.picks, picks))

/** The chef's name for the meal, or a name made from the main ingredient. */
export const mealName = (recipe: Recipe, picks: Version['picks']) =>
  recipe.starters[starterIndex(recipe, picks)]?.name ?? fill(recipe.name, recipe, picks)

export interface CookingStep {
  text: string
  minutes: number
}

/** The recipe's steps for one version, without steps that belong to another swap. */
export function cookingSteps(recipe: Recipe, picks: Version['picks']): CookingStep[] {
  return recipe.steps
    .filter(({ when }) => {
      if (!when) return true
      const chosen = picks[when.slot]
      return chosen !== undefined && (!when.in || when.in.includes(chosen))
    })
    .map((s) => ({ text: fill(s.text, recipe, picks), minutes: s.minutes }))
}

/** Slow options such as brown rice replace the recipe's usual time. */
export function totalMinutes(recipe: Recipe, picks: Version['picks']): number {
  const slow = recipe.slots.flatMap((s) => optionFor(recipe, s.id, picks)?.minutes ?? [])
  return slow.length > 0 ? Math.max(...slow) : recipe.minutes
}
