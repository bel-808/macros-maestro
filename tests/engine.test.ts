import { describe, expect, it } from 'vitest'
import { FEATURES } from '../src/config'
import { findRecipe, getIngredient, RECIPES } from '../src/engine/data'
import { display, macrosOf } from '../src/engine/nutrition'
import { ACTIVE_RANKINGS } from '../src/engine/rankings'
import { checkTargets, matches, misses } from '../src/engine/rules'
import { shoppingList, useUp } from '../src/engine/shopping'
import { solve, type Part } from '../src/engine/solve'
import { suggest, versionsOf, type Request } from '../src/engine/suggest'
import type { Line, Targets } from '../src/engine/types'
import {
  compareCooked, currentFingerprint, fingerprint, shareText, sharedLabel, type Verified,
} from '../src/engine/verify'
import examples from './worked-examples.json'

const ask = (r: Partial<Request> = {}) =>
  suggest({ stock: new Map(), soon: new Set(), targets: null, avoid: [], ranking: 'buy-least', ...r })
const line = (ingredientId: string, grams: number, optional = false): Line => ({ ingredientId, grams, optional })

describe('macros', () => {
  it.each(examples.map((e) => [`${e.starter} (${e.amounts})`, e] as const))('match the worked example: %s', (_, e) => {
    const total = macrosOf(e.lines)
    for (const key of ['kcal', 'protein', 'carbs', 'fat'] as const) expect(total[key]).toBeCloseTo(e.total[key], 1)
    expect(display(total)).toMatchObject({
      kcal: e.display.kcal, protein: e.display.protein, carbs: e.display.carbs, fat: e.display.fat,
    })
    const tags = new Set(e.lines.flatMap((l) => getIngredient(l.ingredientId).allergens!))
    expect([...tags].sort()).toEqual([...e.allergens].sort())
  })
})

describe('matching rules', () => {
  const meal = { kcal: 600, protein: 40, carbs: 60, fat: 20 }
  it('checks only the numbers that were entered', () => {
    expect(matches(meal, { protein: 40 })).toBe(true)
    expect(matches(meal, { protein: 40, fat: 40 })).toBe(false)
  })
  it('allows more protein but not much less', () => {
    expect(matches(meal, { protein: 20 })).toBe(true)
    expect(matches(meal, { protein: 44 })).toBe(true)
    expect(matches(meal, { protein: 45 })).toBe(false)
  })
  it('never accepts a meal outside 300 to 1,000 calories', () => {
    expect(matches({ ...meal, kcal: 1001 }, { protein: 40 })).toBe(false)
    expect(matches({ ...meal, kcal: 299 }, { protein: 40 })).toBe(false)
  })
  it('says what a near miss gets wrong', () => {
    expect(misses(meal, { carbs: 80, protein: 40 })).toEqual([{ key: 'carbs', by: -20 }])
  })
  it('asks people to check numbers that cannot be right', () => {
    expect(checkTargets({})).toHaveLength(1)
    expect(checkTargets({ kcal: 600, protein: 40, carbs: 65, fat: 20 })).toEqual([])
    expect(checkTargets({ kcal: 200 })[0]?.key).toBe('kcal')
    expect(checkTargets({ kcal: 1200 })[0]?.key).toBe('kcal')
    expect(checkTargets({ kcal: 600, protein: 90 })[0]?.key).toBe('protein')
    expect(checkTargets({ kcal: 900, protein: 40, carbs: 40, fat: 20 })[0]?.key).toBe('total')
  })
})

describe('choosing amounts', () => {
  it('finds a fit whenever a full search of the amounts finds one', () => {
    const goals: Targets[] = [
      { kcal: 500, protein: 40 },
      { kcal: 650, protein: 45, carbs: 70, fat: 18 },
      { protein: 50, carbs: 40, fat: 15 },
    ]
    let fits = 0
    for (const id of ['garlic-oyster-stir-fry', 'ginger-soy-fish', 'tomato-egg-stir-fry']) {
      const recipe = findRecipe(id)!
      for (const version of versionsOf(recipe, []).filter((v) => v.size === recipe.slots.filter((s) => s.required).length)) {
        const slots: Part[] = [...version.values()].map((o) => ({ ...o, optional: false }))
        // Fixed foods are held at their usual amounts, so the full search stays small.
        const held: Part[] = recipe.fixed.map((f) => ({ ...f, minGrams: f.grams, maxGrams: f.grams }))
        const all = (parts: Part[]): Line[][] =>
          parts.reduce<Line[][]>((sets, p) => {
            const n = Math.floor((p.maxGrams - p.minGrams) / p.stepGrams + 1e-9) + 1
            const choices = Array.from({ length: n }, (_, i) => line(p.ingredientId, p.minGrams + i * p.stepGrams))
            return sets.flatMap((s) => choices.map((c) => [...s, c]))
          }, [[]])
        const sets = all([...slots, ...held])
        for (const goal of goals) {
          const possible = sets.some((s) => matches(macrosOf(s), goal))
          if (possible) fits++
          expect(solve([...slots, ...held], goal).matched, `${id} ${JSON.stringify(goal)}`).toBe(possible)
        }
      }
    }
    expect(fits).toBeGreaterThan(10)
  })
})

describe('suggestions', () => {
  const targets = { kcal: 600, protein: 40 }
  it('puts only meals that fit in the main list, and near misses apart', () => {
    for (const t of [targets, { protein: 60, carbs: 20, fat: 10 }]) {
      const r = ask({ targets: t })
      for (const m of r.matches) expect(matches(m.macros, t)).toBe(true)
      for (const m of r.closest) expect(m.misses.length).toBeGreaterThan(0)
    }
    expect(ask({ targets }).matches.length).toBeGreaterThan(3)
  })
  it('orders by the fewest things to buy', () => {
    const stock = new Map([['chicken-breast', 300], ['broccoli', 300], ['jasmine-rice', 500], ['garlic', 50], ['oyster-sauce', 100]])
    const { matches: found } = ask({ stock, targets })
    expect(found[0]).toMatchObject({ recipeId: 'garlic-oyster-stir-fry', buyCount: 0 })
    const counts = found.map((s) => s.buyCount)
    expect(counts).toEqual([...counts].sort((a, b) => a - b))
  })
  it('puts food to use soon first when least waste is chosen', () => {
    const stock = new Map([['spinach', 200], ['tomato', 400], ['jasmine-rice', 500], ['eggs', 300]])
    const { matches: found } = ask({ stock, soon: new Set(['spinach', 'tomato']), ranking: 'least-waste' })
    expect(found[0]!.soonUsed).toBe(2)
    const used = found.map((s) => s.soonUsed)
    expect(used).toEqual([...used].sort((a, b) => b - a))
  })
  it('counts food already promised to a picked meal once', () => {
    const lines = [line('chicken-breast', 150)]
    const r = ask({ stock: new Map([['chicken-breast', 150]]), picked: [{ lines, portions: 1 }] })
    for (const s of r.matches.filter((m) => m.picks.protein === 'chicken-breast'))
      expect(s.buy.map((b) => b.ingredientId)).toContain('chicken-breast')
  })
  it('keeps lowest cost hidden until prices exist', () => {
    expect(FEATURES.lowestCost).toBe(false)
    expect(ACTIVE_RANKINGS.map((r) => r.id)).toEqual(['buy-least', 'least-waste'])
  })
  it('answers quickly', () => {
    const stock = new Map(['chicken-breast', 'eggs', 'spinach', 'tomato', 'jasmine-rice', 'carrot'].map((id) => [id, 120]))
    const start = performance.now()
    ask({ stock, targets: { kcal: 600, protein: 40, carbs: 65, fat: 20 } })
    const took = performance.now() - start
    
    expect(took).toBeLessThan(3000)
  })
})

describe('shopping list', () => {
  const meals = [
    { lines: [line('eggs', 100), line('tomato', 200), line('salt', 1)], portions: 2 },
    { lines: [line('eggs', 100), line('garlic', 4, true)], portions: 1 },
  ]
  it('adds meals together before looking in the fridge', () => {
    expect(shoppingList(meals, new Map([['eggs', 200], ['tomato', 400]]))).toEqual([
      { ingredientId: 'eggs', grams: 100, have: 200 },
    ])
  })
  it('takes cooked food out of the fridge and never goes below nothing', () => {
    expect([...useUp(new Map([['eggs', 500], ['tomato', 100], ['tofu', 5]]), meals)]).toEqual([['eggs', 200], ['tofu', 5]])
  })
})

describe('"cooked" labels', () => {
  const recipe = RECIPES[0]!
  const version = { recipeId: recipe.id, picks: recipe.starters[0]!.picks, lines: [line('chicken-thigh', 160)] }
  const cooked = { ...version, fingerprint: currentFingerprint(recipe.id)! }
  const team: Verified = { ...cooked, by: 'team', count: 1, date: '2026-12-20' }

  it('say researched until someone has cooked it', () => {
    expect(sharedLabel(version, []).text).toBe('Researched, not yet cooked by us.')
    expect(sharedLabel(version, [team]).text).toBe('Cooked once by our team, 20 December 2026. Covers method and taste only.')
  })
  it('drop off when the recipe changes', () => {
    expect(fingerprint({ ...recipe, minutes: recipe.minutes + 1 })).not.toBe(cooked.fingerprint)
    expect(sharedLabel(version, [{ ...team, fingerprint: 'old' }]).cooked).toBe(false)
  })
  it('do not carry over to another swap, and mention other amounts', () => {
    expect(compareCooked(cooked, { ...version, picks: { ...version.picks, protein: 'tempeh' } })).toBeNull()
    expect(compareCooked(cooked, { ...version, lines: [line('chicken-thigh', 240)] })).toEqual({
      differs: { ingredientId: 'chicken-thigh', grams: 160 },
    })
  })
  it('share the recipe and nothing private', () => {
    const text = shareText({ ...cooked, portions: 2, worked: true, note: ' Good ' })
    expect(text).toContain('Did it work? Yes')
    expect(text).toContain('Note: Good')
    expect(text).not.toMatch(/target|fridge|avoid|kcal|calorie/i)
  })
})
