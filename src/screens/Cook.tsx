import { useState } from 'react'
import { findRecipe, getIngredient } from '../engine/data'
import { cookingSteps, mealName, totalMinutes } from '../engine/method'
import { sharedLabel } from '../engine/verify'
import { quantity } from '../engine/words'
import type { Meal } from '../state'
import { Foot, Title } from '../ui/bits'
import { MealFacts } from './MealDetail'
import { portionsText, type ScreenProps } from './shared'

interface Props extends ScreenProps {
  meal: Meal
  step: number
  onCooked: (meal: Meal) => void
}

/** Step 0 is "get these out". Each cooking step then has its own screen. */
export function Cook({ state, go, meal, step, onCooked }: Props) {
  const [pressed, setPressed] = useState(false)
  const recipe = findRecipe(meal.recipeId)!
  const steps = cookingSteps(recipe, meal.picks)
  const now = steps[step - 1]
  const later = steps[step]
  const last = step >= steps.length

  return (
    <>
      <div className="body">
        <div className="progress" role="img" aria-label={now ? `Step ${step} of ${steps.length}` : 'Not started'}>
          {steps.map((_, i) => <i key={i} className={i < step ? 'on' : ''} />)}
        </div>
        {now ? (
          <>
            <p className="lime">Step {step} of {steps.length}{now.minutes > 0 && `, ${now.minutes} min`}</p>
            <Title className="step">{now.text}</Title>
            {later && <p className="next small"><b>Up next</b><br />{later.text}</p>}
          </>
        ) : (
          <>
            <Title>First, get these out</Title>
            <p>{mealName(recipe, meal.picks)}. {portionsText(meal.portions)}, about {totalMinutes(recipe, meal.picks)} minutes.</p>
            {recipe.planAhead && <p className="panel warn"><b>Before you start:</b> {recipe.planAhead}</p>}
            <ul className="lines">
              {meal.lines.map((l) => <li key={l.ingredientId}><span>{getIngredient(l.ingredientId).name}</span><b>{quantity(l.ingredientId, l.grams * meal.portions)}</b></li>)}
            </ul>
            <p className="small">Weigh meat and fish raw, rice and noodles dry, and tins drained. You also need: {recipe.equipment.join(', ')}.</p>
            <p className="small">{sharedLabel(meal).text}</p>
            <MealFacts recipe={recipe} meal={meal} hideNumbers={state.hideNumbers} />
          </>
        )}
      </div>
      <Foot>
        {last ? (
          <button className="cta" disabled={pressed} onClick={() => { setPressed(true); onCooked(meal) }}>Mark as cooked</button>
        ) : (
          <button className="cta" onClick={() => go(`cook/${meal.uid}/${step + 1}`)}>{step === 0 ? 'Start cooking' : 'Next step'}</button>
        )}
      </Foot>
    </>
  )
}
