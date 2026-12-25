import { display, MACRO_KEYS } from './nutrition'
import type { MacroKey, Macros, Targets } from './types'

/*
 * Matching rules and limits from the nutrition expert, 25 December 2026.
 * Drafts until a dietitian has reviewed them.
 */

/** No portion is ever planned outside these calories, whatever the person asks for. */
export const MEAL_KCAL = { min: 300, max: 1000 } as const

const TOLERANCE: Record<MacroKey, { share: number; least: number }> = {
  kcal: { share: 0.1, least: 30 },
  protein: { share: 0.1, least: 3 },
  carbs: { share: 0.15, least: 5 },
  fat: { share: 0.15, least: 3 },
}

/** How far a number may be from the target: a share of it, or a small fixed gap if larger. */
export const tolerance = (key: MacroKey, target: number) =>
  Math.max(target * TOLERANCE[key].share, TOLERANCE[key].least)

/** Going over on protein is fine. Everything else has an upper edge too. */
export function band(key: MacroKey, target: number): { low: number; high: number } {
  const gap = tolerance(key, target)
  return { low: target - gap, high: key === 'protein' ? Infinity : target + gap }
}

export const enteredKeys = (t: Targets) => MACRO_KEYS.filter((k) => t[k] !== undefined)

export const LABEL: Record<MacroKey, string> = {
  kcal: 'calories',
  protein: 'protein',
  carbs: 'carbs',
  fat: 'fat',
}

const LOWEST: Macros = { kcal: MEAL_KCAL.min, protein: 10, carbs: 10, fat: 5 }
const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const
const HIGHEST_SHARE = { protein: 0.4, carbs: 0.7, fat: 0.5 } as const
const GRAM_KEYS = ['protein', 'carbs', 'fat'] as const

export interface TargetProblem {
  key: MacroKey | 'total'
  message: string
}

/** Checks typed-in numbers against the per-meal limits. An empty list means they are usable. */
export function checkTargets(t: Targets): TargetProblem[] {
  const problems: TargetProblem[] = []
  if (enteredKeys(t).length === 0)
    return [{ key: 'total', message: 'Enter at least one number for the meal.' }]

  const { kcal, protein, carbs, fat } = t
  if (kcal !== undefined && (kcal < MEAL_KCAL.min || kcal > MEAL_KCAL.max))
    problems.push({
      key: 'kcal',
      message: `Calories for one meal can be ${MEAL_KCAL.min} to ${MEAL_KCAL.max.toLocaleString('en')}.`,
    })

  const allGrams = protein !== undefined && carbs !== undefined && fat !== undefined
  const fromGrams = allGrams ? protein * 4 + carbs * 4 + fat * 9 : undefined
  const energy = Math.min(kcal ?? fromGrams ?? MEAL_KCAL.max, MEAL_KCAL.max)
  for (const key of GRAM_KEYS) {
    const value = t[key]
    if (value === undefined) continue
    const highest = Math.floor((energy * HIGHEST_SHARE[key]) / KCAL_PER_GRAM[key])
    if (value < LOWEST[key] || value > highest)
      problems.push({
        key,
        message: `For a meal of ${display({ kcal: energy, protein: 0, carbs: 0, fat: 0 }).kcal} calories, ${LABEL[key]} can be ${LOWEST[key]} to ${highest} g.`,
      })
  }
  if (problems.length > 0 || fromGrams === undefined) return problems

  if (kcal === undefined && (fromGrams < MEAL_KCAL.min || fromGrams > MEAL_KCAL.max))
    problems.push({
      key: 'total',
      message: `Those macros add up to about ${Math.round(fromGrams / 10) * 10} calories. One meal can be ${MEAL_KCAL.min} to ${MEAL_KCAL.max.toLocaleString('en')}.`,
    })
  if (kcal !== undefined && Math.abs(fromGrams - kcal) > kcal * 0.1)
    problems.push({
      key: 'total',
      message: `Those macros add up to about ${Math.round(fromGrams / 10) * 10} calories, not ${kcal}. Please check them, or leave one empty.`,
    })
  return problems
}

const EPSILON = 1e-9

export function withinLimits(m: Macros): boolean {
  return m.kcal >= MEAL_KCAL.min - EPSILON && m.kcal <= MEAL_KCAL.max + EPSILON
}

/** The one definition of "fits my numbers". */
export function matches(m: Macros, t: Targets): boolean {
  return (
    withinLimits(m) &&
    enteredKeys(t).every((key) => {
      const { low, high } = band(key, t[key]!)
      return m[key] >= low - EPSILON && m[key] <= high + EPSILON
    })
  )
}

export interface Miss {
  key: MacroKey
  /** Positive means over the target. */
  by: number
}

/** What a near miss gets wrong, using the same rounded numbers the person sees. */
export function misses(m: Macros, t: Targets): Miss[] {
  const shown = display(m)
  return enteredKeys(t)
    .filter((key) => {
      const { low, high } = band(key, t[key]!)
      return m[key] < low - EPSILON || m[key] > high + EPSILON
    })
    .map((key) => ({ key, by: shown[key] - t[key]! }))
}
