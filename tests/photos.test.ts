import { readdirSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { findRecipe } from '../src/engine/data'
import { versionsOf } from '../src/engine/suggest'
import { photoOf } from '../src/photos'
import ALT from '../src/photos/alt.json'

const folder = new URL('../src/photos/', import.meta.url)
const files = readdirSync(folder).filter((f) => /\.(webp|jpe?g|png)$/.test(f) && !f.startsWith('welcome.'))

describe('recipe photos', () => {
  it('have alt text for every photo, and no alt text without one', () => {
    expect(Object.keys(ALT).sort()).toEqual(files.map((f) => f.replace(/\.\w+$/, '')).sort())
  })

  it.each(files)('%s shows only on its own meal and is small enough for phones', (file) => {
    const [, recipeId, place] = file.match(/^(.+)-([123])\.\w+$/)!
    const recipe = findRecipe(recipeId!)!
    const { picks } = recipe.starters[Number(place) - 1]!
    const photo = photoOf({ recipeId: recipe.id, picks })!
    expect(photo.url).toContain(file)
    expect(photo.alt.length).toBeGreaterThan(20)
    expect(statSync(new URL(file, folder)).size).toBeLessThan(300_000)

    const all = versionsOf(recipe, []).map((v) => Object.fromEntries([...v].map(([slot, o]) => [slot, o.ingredientId])))
    expect(all.filter((p) => photoOf({ recipeId: recipe.id, picks: p })?.url === photo.url)).toEqual([picks])
  })
})
