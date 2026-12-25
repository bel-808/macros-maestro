import verifiedData from '../data/verified.json'
import { findRecipe } from './data'
import { mealName } from './method'
import { amountText } from './words'
import type { Recipe, Version } from './types'

/**
 * A short code for a recipe's ingredients, amounts and method. When any of
 * them changes, the code changes, and "cooked" labels stop applying by themselves.
 */
export function fingerprint(recipe: Recipe): string {
  const text = JSON.stringify([recipe.minutes, recipe.slots, recipe.fixed, recipe.steps])
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
  return (hash >>> 0).toString(36)
}
const fingerprints = new Map<string, string>()
export function currentFingerprint(recipeId: string): string | undefined {
  const recipe = findRecipe(recipeId)
  if (!recipe) return undefined
  if (!fingerprints.has(recipeId)) fingerprints.set(recipeId, fingerprint(recipe))
  return fingerprints.get(recipeId)
}

export interface CookedVersion extends Version {
  fingerprint: string
}
/** One entry in `src/data/verified.json`. No names are stored. */
export interface Verified extends CookedVersion {
  by: 'team' | 'user'
  count: number
  /** When it was last cooked, as YYYY-MM-DD. */
  date: string
}
export const VERIFIED = verifiedData as unknown as Verified[]

/** Amounts within this share of each other count as the same dish. */
const SAME_AMOUNT = 0.25

/**
 * Null when `cooked` is a different version. Otherwise the ingredient whose
 * amount differs most, or no ingredient when the amounts are alike.
 */
export function compareCooked(cooked: CookedVersion, now: Version): { differs?: { ingredientId: string; grams: number } } | null {
  if (cooked.recipeId !== now.recipeId || cooked.fingerprint !== currentFingerprint(now.recipeId)) return null
  const slots = new Set([...Object.keys(cooked.picks), ...Object.keys(now.picks)])
  for (const slot of slots) if (cooked.picks[slot] !== now.picks[slot]) return null
  let worst = SAME_AMOUNT
  let differs: { ingredientId: string; grams: number } | undefined
  for (const line of cooked.lines) {
    const other = now.lines.find((l) => l.ingredientId === line.ingredientId)
    if (!other || line.optional) continue
    const gap = Math.abs(other.grams - line.grams) / line.grams
    if (gap > worst) [worst, differs] = [gap, { ingredientId: line.ingredientId, grams: line.grams }]
  }
  return differs ? { differs } : {}
}

export const shortDate = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' })

/** The label everyone sees. It covers method, timing and taste, and nothing else. */
export function sharedLabel(now: Version, verified: Verified[] = VERIFIED): { cooked: boolean; text: string } {
  for (const by of ['team', 'user'] as const)
    for (const entry of verified) {
      const same = entry.by === by && compareCooked(entry, now)
      if (!same) continue
      const who =
        by === 'team'
          ? `Cooked ${entry.count === 1 ? 'once' : `${entry.count} times`} by our team, ${shortDate(entry.date)}`
          : `Cooked by ${entry.count} user${entry.count === 1 ? '' : 's'}`
      const at = same.differs ? `, with ${amountText(same.differs.ingredientId, same.differs.grams)}` : ''
      return { cooked: true, text: `${who}${at}. Covers method and taste only.` }
    }
  return { cooked: false, text: 'Researched, not yet cooked by us.' }
}

export interface Outcome extends CookedVersion {
  portions: number
  worked: boolean | null
  note: string
}

/** Text for sharing. It never includes targets, the fridge list or foods to avoid. */
export function shareText(o: Outcome): string {
  const recipe = findRecipe(o.recipeId)!
  return [
    `I cooked: ${mealName(recipe, o.picks)}`,
    `Recipe: ${o.recipeId}, version ${o.fingerprint}`,
    `Portions: ${o.portions}`,
    `For one portion: ${o.lines.map((l) => amountText(l.ingredientId, l.grams)).join(', ')}`,
    `Did it work? ${o.worked === null ? 'No answer' : o.worked ? 'Yes' : 'Needs a fix'}`,
    ...(o.note.trim() ? [`Note: ${o.note.trim()}`] : []),
  ].join('\n')
}
