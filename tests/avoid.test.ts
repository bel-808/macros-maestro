import { describe, expect, it } from 'vitest'
import { AVOID_GROUPS, AVOIDABLE_FOODS, avoidOne, isAvoided } from '../src/engine/avoid'
import { INGREDIENTS, RECIPES } from '../src/engine/data'
import { suggest, versionsOf } from '../src/engine/suggest'
import type { Ingredient } from '../src/engine/types'

/*
 * The foods-to-avoid filter is the one part of the app where a mistake can
 * hurt someone, so it is tested on its own, against the raw data.
 */

const TAGS = ['egg', 'milk', 'soy', 'gluten', 'fish', 'crustacean', 'mollusc', 'peanut', 'tree-nut', 'sesame', 'sulphite']
const byId = new Map(INGREDIENTS.map((i) => [i.id, i]))
const everythingAtHome = new Map(INGREDIENTS.map((i) => [i.id, 5000]))

/** Every ingredient id that a set of suggestions would put in front of the person. */
function shown(avoid: string[], stock: Map<string, number>): Set<string> {
  const ids = new Set<string>()
  for (const targets of [null, { kcal: 600, protein: 40 }]) {
    const result = suggest({ stock, soon: new Set(), targets, avoid, ranking: 'buy-least' })
    for (const s of [...result.matches, ...result.closest]) {
      for (const l of s.lines) ids.add(l.ingredientId)
      for (const b of s.buy) ids.add(b.ingredientId)
      for (const id of Object.values(s.picks)) ids.add(id)
    }
  }
  return ids
}

describe('foods to avoid', () => {
  it('offers a setting for every allergen tag in the data', () => {
    const inData = new Set(INGREDIENTS.flatMap((i) => i.allergens ?? []))
    for (const tag of inData) expect(TAGS).toContain(tag)
    for (const tag of TAGS) expect(AVOID_GROUPS.map((g) => g.id)).toContain(tag)
  })

  it.each(TAGS)('never lets an ingredient tagged %s into any version of any recipe', (tag) => {
    for (const recipe of RECIPES)
      for (const version of versionsOf(recipe, [tag])) {
        const ids = [
          ...[...version.values()].map((o) => o.ingredientId),
          ...recipe.fixed.filter((f) => !f.optional).map((f) => f.ingredientId),
        ]
        for (const id of ids) expect(byId.get(id)!.allergens, `${recipe.id}: ${id}`).not.toContain(tag)
      }
  })

  it.each(AVOID_GROUPS.map((g) => g.id))('keeps %s out of suggestions and shopping', (group) => {
    for (const stock of [new Map<string, number>(), everythingAtHome])
      for (const id of shown([group], stock)) {
        const i = byId.get(id)!
        if (TAGS.includes(group)) expect(i.allergens).not.toContain(group)
        else if (group === 'beef') expect(id).not.toMatch(/beef/)
        else expect(i.dietTags).not.toContain(group.replace('diet:', ''))
      }
  })

  it('keeps every single food out when it is avoided on its own', { timeout: 120_000 }, () => {
    for (const food of AVOIDABLE_FOODS) {
      expect(isAvoided(food.id, [avoidOne(food.id)])).toBe(true)
      expect(shown([avoidOne(food.id)], everythingAtHome).has(food.id), food.id).toBe(false)
    }
  })

  it('treats all tags together as strictly as each alone', () => {
    for (const id of shown(TAGS, everythingAtHome)) expect(byId.get(id)!.allergens).toEqual([])
  })

  describe('when something is unknown', () => {
    const base = byId.get('broccoli')!
    const look = (change: Partial<Ingredient>) => () => ({ ...base, ...change }) as Ingredient

    it('avoids an ingredient whose allergens nobody has checked', () => {
      expect(isAvoided('broccoli', ['egg'], look({ allergens: null }))).toBe(true)
      expect(isAvoided('broccoli', ['egg'], look({ allergens: undefined }))).toBe(true)
      expect(isAvoided('broccoli', [avoidOne('carrot')], look({ allergens: null }))).toBe(true)
    })
    it('avoids an ingredient that does not exist', () => {
      expect(isAvoided('no-such-food', ['egg'])).toBe(true)
    })
    it('avoids everything when the setting is not recognised', () => {
      expect(isAvoided('broccoli', ['a-tag-from-the-future'])).toBe(true)
    })
  })

  it('hides nothing when nothing is avoided', () => {
    for (const i of INGREDIENTS) expect(isAvoided(i.id, [])).toBe(false)
  })
})
