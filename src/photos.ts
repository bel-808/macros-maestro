import { findRecipe } from './engine/data'
import { starterIndex } from './engine/method'
import type { Version } from './engine/types'
import ALT from './photos/alt.json'

/**
 * Photos in `src/photos`, named `<recipe id>-<1, 2 or 3>`. The number is the
 * meal's place in the recipe's `starters` list. See `docs/photo-prompts.md`.
 */
const files = import.meta.glob<string>('./photos/*.{webp,jpg,jpeg,png}', {
  eager: true,
  query: '?url',
  import: 'default',
})
const byName = new Map(
  Object.entries(files).map(([path, url]) => [path.replace(/^.*\/|\.\w+$/g, ''), url]),
)

export interface MealPhoto {
  url: string
  /** What the photo shows, from `src/photos/alt.json`. */
  alt: string
}

/** A photo belongs to one exact meal, so any swap goes back to "Photo to come". */
export function photoOf({ recipeId, picks }: Pick<Version, 'recipeId' | 'picks'>): MealPhoto | undefined {
  const recipe = findRecipe(recipeId)
  const place = recipe ? starterIndex(recipe, picks) : -1
  const name = `${recipeId}-${place + 1}`
  const url = place < 0 ? undefined : byName.get(name)
  return url ? { url, alt: (ALT as Record<string, string>)[name] ?? '' } : undefined
}
export const WELCOME_PHOTO = byName.get('welcome')
