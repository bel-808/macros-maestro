import { getIngredient } from './data'
import { inSentence } from './method'
import { LABEL, type Miss } from './rules'
import type { Macros, Targets } from './types'
import { display } from './nutrition'
import { enteredKeys } from './rules'

export const joinWords = (words: string[]) =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`

const whole = (n: number) => String(Math.round(n * 10) / 10)

/** "150 g", or "2" for things people count, such as eggs. */
export function quantity(ingredientId: string, grams: number): string {
  const piece = getIngredient(ingredientId).gramsPerPiece
  return piece ? whole(grams / piece) : `${whole(grams)} g`
}

/** "150 g chicken breast" or "2 eggs". */
export function amountText(ingredientId: string, grams: number): string {
  const name = inSentence(ingredientId)
  const piece = getIngredient(ingredientId).gramsPerPiece
  return `${quantity(ingredientId, grams)} ${piece && grams === piece ? name.replace(/s$/, '') : name}`
}

const unit = (key: Miss['key']) => (key === 'kcal' ? '' : ' g')

export function missText({ key, by }: Miss): string {
  return `${Math.abs(by)}${unit(key)} ${by > 0 ? 'over' : 'short'} on ${LABEL[key]}`
}

/** "On target" or the gaps, for a meal that already fits. */
export function gapText(m: Macros, t: Targets): string {
  const shown = display(m)
  const gaps = enteredKeys(t)
    .map((key) => ({ key, by: shown[key] - t[key]! }))
    .filter((g) => g.by !== 0)
  if (gaps.length === 0) return 'Right on your numbers.'
  return `${joinWords(gaps.map((g) => `${Math.abs(g.by)}${unit(g.key)} ${g.by > 0 ? 'over' : 'under'} on ${LABEL[g.key]}`))}. That fits.`
}
