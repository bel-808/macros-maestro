import { describe, expect, it } from 'vitest'
import { defaultGrams, findFoods, gramsOf, readTyped, stockOf, withStock } from '../src/engine/fridge'
import { RECIPES } from '../src/engine/data'
import { mealName } from '../src/engine/method'
import { currentFingerprint } from '../src/engine/verify'
import { activeTargets, EMPTY, readState } from '../src/state'

describe('typing in food', () => {
  it('reads amounts before or after the name', () => {
    const [a, b, c, d, e] = readTyped('300 g chicken breast, 4 eggs, spinach 200g, 1kg tomatoes, tau kwa')
    expect(a).toMatchObject({ foods: ['chicken-breast'], grams: 300 })
    expect(b).toMatchObject({ foods: ['eggs'], pieces: 4 })
    expect(gramsOf('eggs', b!)).toBe(200)
    expect(c).toMatchObject({ foods: ['spinach'], grams: 200 })
    expect(d).toMatchObject({ foods: ['tomato'], grams: 1000 })
    expect(e).toMatchObject({ foods: ['firm-tofu'] })
    expect(gramsOf('firm-tofu', e!)).toBe(defaultGrams('firm-tofu'))
  })
  it('asks when a word could mean several foods', () => {
    expect(findFoods('chicken').sort()).toEqual(['chicken-breast', 'chicken-thigh', 'minced-chicken'])
    expect(findFoods('tofu').sort()).toEqual(['firm-tofu', 'silken-tofu'])
  })
  it('does not guess', () => {
    expect(findFoods('dragonfruit')).toEqual([])
    expect(findFoods('cooked rice')).toEqual([])
    expect(findFoods('  ')).toEqual([])
  })
  it('keeps unknown food in the list when stock changes', () => {
    const fridge = [
      { key: 'a', id: 'eggs', name: 'Eggs', grams: 100, soon: true },
      { key: 'b', id: null, name: 'Dragonfruit', grams: 0, soon: false },
    ]
    expect([...stockOf(fridge)]).toEqual([['eggs', 100]])
    expect(withStock(fridge, new Map()).map((f) => f.key)).toEqual(['b'])
  })
})

describe('meal names', () => {
  it('use the chef’s name only for that exact meal', () => {
    const recipe = RECIPES.find((r) => r.id === 'garlic-oyster-stir-fry')!
    const picks = recipe.starters[0]!.picks
    expect(mealName(recipe, picks)).toBe('Chicken and broccoli stir-fry')
    expect(mealName(recipe, { ...picks, vegetable: 'carrot' })).toBe('Garlic-oyster stir-fry with chicken breast')
  })
})

describe('saved data', () => {
  const recipe = RECIPES[0]!
  const meal = {
    uid: 'm', recipeId: recipe.id, fingerprint: currentFingerprint(recipe.id), portions: 1,
    picks: recipe.starters[0]!.picks, lines: [{ ingredientId: 'chicken-thigh', grams: 160, optional: false }],
  }
  it('survives a round trip', () => {
    const state = { ...EMPTY, avoid: ['egg'], targets: { protein: 40 }, targetsAllowed: true, meals: [meal] }
    expect(readState(JSON.stringify(state))).toEqual(state)
  })
  it.each([null, '', '{', '[]', '7', '{"fridge":5,"meals":[1],"avoid":{},"targets":[]}'])('starts clean from %s', (json) => {
    expect(readState(json)).toEqual(EMPTY)
  })
  it('drops meals whose recipe has changed', () => {
    const read = (m: object) => readState(JSON.stringify({ meals: [{ ...meal, ...m }] })).meals
    expect(read({})).toHaveLength(1)
    expect(read({ fingerprint: 'old' })).toHaveLength(0)
    expect(read({ recipeId: 'gone' })).toHaveLength(0)
    expect(read({ picks: { protein: 'gone' } })).toHaveLength(0)
  })
  it('keeps an avoid setting it does not know, so that the filter stays strict', () => {
    expect(readState('{"avoid":["future-tag"]}').avoid).toEqual(['future-tag'])
  })
  it('uses targets only after the safety question allows it', () => {
    const targets = { protein: 40 }
    expect(activeTargets({ ...EMPTY, targets })).toBeNull()
    expect(activeTargets({ ...EMPTY, targets, targetsAllowed: false })).toBeNull()
    expect(activeTargets({ ...EMPTY, targets, targetsAllowed: true })).toEqual(targets)
  })
})
