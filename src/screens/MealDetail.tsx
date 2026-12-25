import { useState } from 'react'
import { AVOID_GROUPS } from '../engine/avoid'
import { findRecipe, getIngredient } from '../engine/data'
import { stockOf } from '../engine/fridge'
import { inSentence, mealName, shortName, totalMinutes } from '../engine/method'
import { shoppingList, useUp } from '../engine/shopping'
import type { Recipe, Version } from '../engine/types'
import { compareCooked, currentFingerprint, sharedLabel } from '../engine/verify'
import { amountText, gapText, joinWords, missText, quantity } from '../engine/words'
import { photoOf } from '../photos'
import { activeTargets, newId } from '../state'
import { AI_PHOTO, Count, ESTIMATE, Foot, MacroRow, Photo, Title } from '../ui/bits'
import type { MealProps } from './shared'

const allergenName = (tag: string) => AVOID_GROUPS.find((g) => g.id === tag)?.label.toLowerCase() ?? tag

/** Allergens, storage and sources. Shown before picking and again while cooking. */
export function MealFacts({ recipe, meal, hideNumbers }: { recipe: Recipe; meal: Version; hideNumbers: boolean }) {
  const foods = meal.lines.map((l) => getIngredient(l.ingredientId))
  const tags = [...new Set(foods.flatMap((f) => f.allergens ?? []))]
  const unchecked = foods.filter((f) => f.allergens === null)
  const packets = foods.filter((f) => f.allergenCheckLabel)
  const notes = foods.filter((f) => f.note && (f.allergenCheckLabel || (f.closestMatchOnly && !hideNumbers)))
  const { fridgeDays, freezerMonths, reheat, notes: storageNotes } = recipe.storage
  return (
    <>
      <div className="panel warn stack small">
        <p><b>Allergens in typical versions:</b> {tags.length ? joinWords(tags.map(allergenName)) : 'none of the ones we track'}.</p>
        {unchecked.length > 0 && <p>Not checked yet: {joinWords(unchecked.map((f) => inSentence(f.id)))}.</p>}
        {packets.length > 0 && <p>Read the packet for {joinWords(packets.map((f) => inSentence(f.id)))}. Brands and traces differ.</p>}
      </div>
      <details>
        <summary>Keeping and reheating</summary>
        <div className="small">
          <p><b>{fridgeDays === 0 ? 'Eat at once, do not keep.' : `In the fridge: up to ${fridgeDays} day${fridgeDays === 1 ? '' : 's'}.`}</b>
            {freezerMonths ? ` In the freezer: up to ${freezerMonths} months.` : ''}</p>
          <p>{storageNotes}</p>
          <p>{reheat}</p>
        </div>
      </details>
      <details>
        <summary>Where this comes from</summary>
        <div className="small">
          <p>Our recipe, written after comparing these:</p>
          <ul className="bullets">
            {recipe.references.map((r) => <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{r.title}</a></li>)}
          </ul>
          {!hideNumbers && (
            <>
              <p>Nutrition figures are from USDA FoodData Central, for raw, dry or drained weights:</p>
              <ul className="bullets">
                {foods.map((f) => <li key={f.id}><a href={f.source.url} target="_blank" rel="noreferrer">{shortName(f.id)}</a>{f.closestMatchOnly && ' (closest match)'}</li>)}
              </ul>
            </>
          )}
          {notes.map((f) => <p key={f.id}><b>{shortName(f.id)}:</b> {f.note}</p>)}
        </div>
      </details>
    </>
  )
}

export function MealDetail({ state, update, go, open }: MealProps) {
  const [portions, setPortions] = useState(() => (open ? findRecipe(open.recipeId)!.portionsMin : 1))
  if (!open) return null
  const recipe = findRecipe(open.recipeId)!
  const targets = activeTargets(state)
  const left = useUp(stockOf(state.fridge), state.meals)
  const buy = shoppingList([{ lines: open.lines, portions }], left)
  const mine = state.cooked.filter((c) => compareCooked(c, open) !== null).at(-1)

  function pick(then: 'list' | 'cook') {
    const uid = newId()
    const { recipeId, picks, lines } = open!
    update({ meals: [...state.meals, { uid, recipeId, picks, lines, portions, fingerprint: currentFingerprint(recipeId)! }] })
    go(then === 'cook' ? `cook/${uid}` : 'list')
  }

  return (
    <>
      <Photo meal={open} className="hero" />
      <div className="body">
        <Title>{mealName(recipe, open.picks)}</Title>
        <p className="small">
          {totalMinutes(recipe, open.picks)} minutes. You need: {recipe.equipment.join(', ')}. {sharedLabel(open).text}
        </p>
        {mine && (
          <div className="row">
            <span className="badge">✓ You cooked this</span>
            <button className="link" onClick={() => go(`result/${mine.uid}`)}>Your note</button>
          </div>
        )}
        {recipe.planAhead && <p className="panel warn"><b>Plan ahead:</b> {recipe.planAhead}</p>}
        <div className="card stack">
          {!state.hideNumbers && (
            <>
              <MacroRow macros={open.macros} />
              {targets && <p className="strong">{open.matched ? gapText(open.macros, targets) : `Not quite: ${joinWords(open.misses.map(missText))}.`}</p>}
              <p className="ai">{ESTIMATE}</p>
            </>
          )}
          <p><b>{buy.length ? 'To buy: ' : 'Nothing to buy. '}</b>{buy.length ? `${joinWords(buy.map((b) => amountText(b.ingredientId, b.grams)))}.` : 'It’s all in your fridge.'}</p>
          {photoOf(open) && <p className="ai">{AI_PHOTO}</p>}
        </div>
        <div className="row">
          <b>Portions</b>
          <Count label="portions" value={portions} step={1} min={recipe.portionsMin} max={recipe.portionsMax} onChange={(n) => setPortions(Math.round(n))} />
        </div>
        <div>
          <h2>For {portions === 1 ? 'one portion' : `${portions} portions`}</h2>
          <ul className="lines">
            {open.lines.map((l) => <li key={l.ingredientId}><span>{getIngredient(l.ingredientId).name}</span><b>{quantity(l.ingredientId, l.grams * portions)}</b></li>)}
          </ul>
        </div>
        <MealFacts recipe={recipe} meal={open} hideNumbers={state.hideNumbers} />
      </div>
      <Foot>
        <button className="cta" onClick={() => pick('list')}>Pick this meal</button>
        {buy.length === 0 && <button className="second" onClick={() => pick('cook')}>Cook it now</button>}
      </Foot>
    </>
  )
}
