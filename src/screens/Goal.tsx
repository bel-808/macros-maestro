import { avoidLabel } from '../engine/avoid'
import { inSentence } from '../engine/method'
import { MACRO_KEYS } from '../engine/nutrition'
import { ACTIVE_RANKINGS } from '../engine/rankings'
import { enteredKeys, LABEL } from '../engine/rules'
import { joinWords } from '../engine/words'
import { activeTargets } from '../state'
import { Foot, Title } from '../ui/bits'
import { usable, type ScreenProps } from './shared'

export function Goal({ state, update, go }: ScreenProps) {
  const have = usable(state.fridge)
  const named = have.slice(0, 4).map((f) => inSentence(f.id!))
  if (have.length > 4) named.push(`${have.length - 4} more`)
  const targets = activeTargets(state)
  const numbers = targets
    ? state.hideNumbers
      ? 'Set, and hidden'
      : joinWords(MACRO_KEYS.filter((k) => enteredKeys(targets).includes(k)).map((k) => `${targets[k]}${k === 'kcal' ? '' : ' g'} ${LABEL[k]}`))
    : state.targetsAllowed === false
      ? 'Off'
      : 'Not set'

  return (
    <>
      <div className="body">
        <Title className="say">
          {have.length ? <>I’ve got <em>{joinWords(named)}</em>. Tonight, help me…</> : <>My fridge is empty. Tonight, help me…</>}
        </Title>
        <div className="stack">
          {ACTIVE_RANKINGS.map((r) => (
            <button className="go" key={r.id} aria-pressed={state.ranking === r.id} onClick={() => update({ ranking: r.id })}>
              <b>{r.name}</b>
              <span>{r.hint}</span>
              {r.note && state.ranking === r.id && <span>{r.note}</span>}
            </button>
          ))}
        </div>
        <div className="panel">
          <div className="row">
            <p className="small"><b>Per meal:</b> {numbers}</p>
            <button className="link" aria-label="Edit your numbers" onClick={() => go('numbers')}>Edit</button>
          </div>
          <div className="row">
            <p className="small"><b>Avoiding:</b> {state.avoid.length ? joinWords(state.avoid.map(avoidLabel)) : 'Nothing'}</p>
            <button className="link" aria-label="Edit foods to avoid" onClick={() => go('avoid')}>Edit</button>
          </div>
        </div>
      </div>
      <Foot><button className="cta" onClick={() => go('recipes')}>Show me meals</button></Foot>
    </>
  )
}
