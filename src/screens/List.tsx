import { findRecipe, getIngredient } from '../engine/data'
import { stockOf } from '../engine/fridge'
import { inSentence, mealName } from '../engine/method'
import { shoppingList, staplesNeeded } from '../engine/shopping'
import { shortDate } from '../engine/verify'
import { joinWords, quantity } from '../engine/words'
import { Count, Foot, Title } from '../ui/bits'
import type { ScreenProps } from './shared'

const NUMBER = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
const spelled = (n: number) => NUMBER[n] ?? String(n)

export function List({ state, update, go }: ScreenProps) {
  const { meals, cooked } = state
  const buy = shoppingList(meals, stockOf(state.fridge))
  const count = `${spelled(meals.length).toLowerCase()} meal${meals.length === 1 ? '' : 's'}`

  return (
    <>
      <div className="body">
        <Title>
          {meals.length === 0 ? 'No meals picked yet.'
            : buy.length === 0 ? 'Nothing to buy. You’re set.'
            : `${spelled(buy.length)} thing${buy.length === 1 ? '' : 's'}, then you’re set for ${count}.`}
        </Title>
        {buy.length > 0 && (
          <div className="card stack">
            <h2>What to buy</h2>
            <ul className="lines">
              {buy.map((b) => (
                <li key={b.ingredientId}>
                  <label className="tick">
                    <input type="checkbox" />
                    <span>
                      {getIngredient(b.ingredientId).name}
                      {b.have > 0 && <><br /><span className="small">You have {quantity(b.ingredientId, b.have)} already</span></>}
                    </span>
                  </label>
                  <b>{quantity(b.ingredientId, b.grams)}</b>
                </li>
              ))}
            </ul>
            <p className="small">These are the weights you’ll cook with, after peeling, draining or shelling. Packs may be bigger. If you have an allergy, read every packet.</p>
          </div>
        )}
        {meals.length > 0 && (
          <>
            <p className="small">Check that you still have {joinWords(staplesNeeded(meals).map(inSentence))}.</p>
            <h2>Your meals</h2>
            {meals.map((m) => {
              const recipe = findRecipe(m.recipeId)!
              const name = mealName(recipe, m.picks)
              return (
                <div className="panel stack" key={m.uid}>
                  <p className="serif" style={{ fontSize: 20, lineHeight: 1.2 }}>{name}</p>
                  {recipe.planAhead && <p className="small">{recipe.planAhead}</p>}
                  <div className="row">
                    <span>Portions</span>
                    <Count
                      label={`portions of ${name}`} value={m.portions} step={1} min={recipe.portionsMin} max={recipe.portionsMax}
                      onChange={(n) => update({ meals: meals.map((o) => (o === m ? { ...m, portions: Math.round(n) } : o)) })}
                    />
                  </div>
                  <div className="two">
                    <button className="second" aria-label={`Remove ${name}`} onClick={() => update({ meals: meals.filter((o) => o !== m) })}>Remove</button>
                    <button className="cta" aria-label={`Cook ${name}`} onClick={() => go(`cook/${m.uid}`)}>Cook this</button>
                  </div>
                </div>
              )
            })}
          </>
        )}
        {cooked.length > 0 && (
          <>
            <h2>What you’ve cooked</h2>
            <ul className="lines">
              {[...cooked].reverse().map((c) => (
                <li key={c.uid}>
                  <span>{mealName(findRecipe(c.recipeId)!, c.picks)}<br /><span className="small">{shortDate(c.date)}. {c.worked === null ? 'No answer yet' : c.worked ? 'It worked' : 'Needs a fix'}</span></span>
                  <button className="link" aria-label={`Your note on ${mealName(findRecipe(c.recipeId)!, c.picks)}`} onClick={() => go(`result/${c.uid}`)}>Your note</button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <Foot><button className={meals.length ? 'second' : 'cta'} onClick={() => go('recipes')}>{meals.length ? 'Add another meal' : 'Find a meal'}</button></Foot>
    </>
  )
}
