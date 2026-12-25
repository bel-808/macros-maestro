import { useMemo, useRef } from 'react'
import { getIngredient } from '../engine/data'
import { soonOf, stockOf } from '../engine/fridge'
import { inSentence, mealName, totalMinutes } from '../engine/method'
import { findRecipe } from '../engine/data'
import { display } from '../engine/nutrition'
import { ACTIVE_RANKINGS, getRanking } from '../engine/rankings'
import { suggest, type Suggestion } from '../engine/suggest'
import { joinWords, missText } from '../engine/words'
import { activeTargets, type State } from '../state'
import { photoOf } from '../photos'
import { AI_PHOTO, ESTIMATE, Photo, Title } from '../ui/bits'
import { compareCooked } from '../engine/verify'
import type { MealProps } from './shared'

const cookedBefore = (state: State, s: Suggestion) => state.cooked.some((c) => compareCooked(c, s) !== null)

/** One line on why this meal is here, in the terms the person chose. */
function reason(s: Suggestion, ranking: string, soonCount: number): string {
  const buying = s.buy.map((b) => inSentence(b.ingredientId))
  const buy = buying.length === 0 ? 'Nothing to buy.' : `Buy ${buying.length}: ${joinWords(buying)}.`
  if (ranking !== 'least-waste') return buy
  if (soonCount === 0) return `Uses ${s.freshUsed} fresh thing${s.freshUsed === 1 ? '' : 's'} you have. ${buy}`
  return s.soonUsed === 0
    ? `Uses none of your use-soon food. ${buy}`
    : `Helps use up your ${joinWords(s.soonIds.map(inSentence))}. ${buy}`
}

export function Recipes({ state, update, go, setOpen }: MealProps) {
  const { fridge, avoid, ranking, meals, hideNumbers } = state
  const targets = activeTargets(state)
  const targetsKey = JSON.stringify(targets)
  const soon = useMemo(() => soonOf(fridge), [fridge])
  const result = useMemo(
    () => suggest({ stock: stockOf(fridge), soon, targets: JSON.parse(targetsKey), avoid, ranking, picked: meals }),
    [fridge, soon, targetsKey, avoid, ranking, meals],
  )
  const reel = useRef<HTMLDivElement>(null)
  const chosen = getRanking(ranking)
  const slide = (by: number) => reel.current?.scrollBy({ left: by * reel.current.clientWidth * 0.86, behavior: 'smooth' })
  const open = (s: Suggestion) => { setOpen(s); go('meal') }

  const card = (s: Suggestion, near = false) => {
    const recipe = findRecipe(s.recipeId)!
    const m = display(s.macros)
    return (
      <button className={`dish ${near ? 'near' : ''}`} key={`${s.recipeId}${JSON.stringify(s.picks)}`} onClick={() => open(s)}>
        <Photo meal={s} />
        <span className="text">
          <span className="name">{mealName(recipe, s.picks)}</span>
          {near && !hideNumbers && <span className="why">{joinWords(s.misses.map(missText))}.</span>}
          <span className="why">{reason(s, chosen.id, soon.size)}</span>
          {!hideNumbers && <span className="small">About {m.kcal} kcal, {m.protein} g protein, {m.carbs} g carbs, {m.fat} g fat</span>}
          <span className="small">{totalMinutes(recipe, s.picks)} minutes{recipe.planAhead ? `. ${recipe.planAhead}` : ''}</span>
          {cookedBefore(state, s) && <span><span className="badge">✓ You cooked this</span></span>}
        </span>
      </button>
    )
  }
  const all = [...result.matches, ...result.closest]

  return (
    <div className="body">
      <Title>{result.matches.length ? 'How about this?' : result.nothingLeft ? 'Nothing left to cook.' : 'Nothing hits your numbers yet.'}</Title>
      {result.nothingLeft ? (
        <div className="card stack">
          <p>Your foods to avoid rule out every recipe we have so far.</p>
          <button className="second" onClick={() => go('avoid')}>Change foods to avoid</button>
        </div>
      ) : (
        <>
          <div className="seg" role="group" aria-label="What matters today">
            {ACTIVE_RANKINGS.map((r) => (
              <button key={r.id} aria-pressed={r.id === chosen.id} onClick={() => { update({ ranking: r.id }); reel.current?.scrollTo({ left: 0 }) }}>{r.name}</button>
            ))}
          </div>
          {chosen.note && <p className="small">{chosen.note}</p>}
          {result.matches.length > 0 && (
            <>
              <div className="reel" ref={reel}>{result.matches.map((s) => card(s))}</div>
              <div className="row">
                <p className="small">{result.matches.length} meal{result.matches.length === 1 ? '' : 's'}{targets ? ' that fit your numbers' : ''}</p>
                {result.matches.length > 1 && (
                  <span>
                    <button className="chip" aria-label="Previous meals" onClick={() => slide(-1)}>←</button>{' '}
                    <button className="chip" aria-label="More meals" onClick={() => slide(1)}>→</button>
                  </span>
                )}
              </div>
            </>
          )}
          {result.closest.length > 0 && (
            <>
              {result.matches.length > 0 ? <h2>Close, but not quite</h2>
                : <p>These come closest. You could also change one number and look again.</p>}
              <div className="reel">{result.closest.map((s) => card(s, true))}</div>
              <button className="link" onClick={() => go('numbers')}>Change my numbers</button>
            </>
          )}
          <p className="ai">
            {all.some(photoOf) && `${AI_PHOTO} `}{!hideNumbers && ESTIMATE}
            {all.some((s) => s.lines.some((l) => getIngredient(l.ingredientId).allergenCheckLabel)) && ' If you have an allergy, read every packet.'}
          </p>
        </>
      )}
    </div>
  )
}
