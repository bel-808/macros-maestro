import { describe, expect, it } from 'vitest'
import { findIngredient, INGREDIENTS, RECIPES } from '../src/engine/data'
import { cookingSteps, mealName, totalMinutes } from '../src/engine/method'
import { solve } from '../src/engine/solve'
import { versionsOf } from '../src/engine/suggest'

/** Guards recipe and ingredient files, so a bad edit fails here and not in someone's kitchen. */
describe('ingredients', () => {
  it('have unique ids, usable numbers and a source', () => {
    expect(new Set(INGREDIENTS.map((i) => i.id)).size).toBe(INGREDIENTS.length)
    for (const i of INGREDIENTS) {
      const { kcal, protein, carbs, fat } = i.per100g
      for (const n of [kcal, protein, carbs, fat]) expect(Number.isFinite(n) && n >= 0, i.id).toBe(true)
      expect(protein + carbs + fat, i.id).toBeLessThanOrEqual(101)
      expect(i.source.url, i.id).toMatch(/^https:\/\/fdc\.nal\.usda\.gov\//)
    }
  })
})

describe.each(RECIPES.map((r) => [r.id, r] as const))('%s', (_, recipe) => {
  const amounts = [...recipe.slots.flatMap((s) => s.options), ...recipe.fixed]

  it('uses known ingredients and sensible amounts', () => {
    for (const a of amounts) {
      expect(findIngredient(a.ingredientId), a.ingredientId).toBeDefined()
      expect(a.minGrams).toBeLessThanOrEqual(a.grams)
      expect(a.grams).toBeLessThanOrEqual(a.maxGrams)
      expect(a.stepGrams).toBeGreaterThan(0)
    }
  })

  it('refers only to slots and foods it has', () => {
    for (const { when } of recipe.steps) {
      if (!when) continue
      const slot = recipe.slots.find((s) => s.id === when.slot)
      expect(slot).toBeDefined()
      for (const id of when.in ?? []) expect(slot!.options.map((o) => o.ingredientId)).toContain(id)
    }
    for (const starter of recipe.starters)
      for (const [slot, id] of Object.entries(starter.picks))
        expect(recipe.slots.find((s) => s.id === slot)?.options.map((o) => o.ingredientId)).toContain(id)
  })

  it('reads properly in every version, with no ingredient twice', () => {
    for (const version of versionsOf(recipe, [])) {
      const picks = Object.fromEntries([...version].map(([s, o]) => [s, o.ingredientId]))
      expect(mealName(recipe, picks)).not.toMatch(/[{}]/)
      const steps = cookingSteps(recipe, picks)
      expect(steps.length).toBeGreaterThan(1)
      for (const s of steps) expect(s.text).not.toMatch(/[{}]|undefined/)
      expect(totalMinutes(recipe, picks)).toBeGreaterThan(0)
      const ids = [...Object.values(picks), ...recipe.fixed.map((f) => f.ingredientId)]
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('can be planned within 300 to 1,000 calories in every version', () => {
    for (const version of versionsOf(recipe, [])) {
      const parts = [...[...version.values()].map((o) => ({ ...o, optional: false })), ...recipe.fixed]
      const { macros, matched } = solve(parts, null)
      expect(matched, `${[...version.values()].map((o) => o.ingredientId)}: ${macros.kcal}`).toBe(true)
    }
  })
})
