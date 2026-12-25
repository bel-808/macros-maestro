import { useState } from 'react'
import { AVOID_GROUPS, AVOIDABLE_FOODS, avoidLabel, avoidOne, isAvoided } from '../engine/avoid'
import { unknownAvoid } from '../state'
import { Foot, Title } from '../ui/bits'
import type { ScreenProps } from './shared'

export function Avoid({ state, update, go }: ScreenProps) {
  const { avoid, meals } = state
  const [message, setMessage] = useState('')

  function set(next: string[]) {
    // A meal that was picked earlier must not slip past a new setting.
    const kept = meals.filter((m) => !m.lines.some((l) => isAvoided(l.ingredientId, next)))
    const dropped = meals.length - kept.length
    update({ avoid: next, meals: kept })
    setMessage(dropped ? `I took ${dropped} picked meal${dropped === 1 ? '' : 's'} off your list, because of this change.` : '')
  }
  const toggle = (id: string) => set(avoid.includes(id) ? avoid.filter((a) => a !== id) : [...avoid, id])
  const groups = AVOID_GROUPS.map((g) => g.id)
  const singles = [...avoid.filter((a) => !groups.includes(a) && !unknownAvoid(state).includes(a)), ...unknownAvoid(state)]

  return (
    <>
      <div className="body">
        <Title>Anything you don’t eat?</Title>
        <p>I’ll leave out every recipe and shopping item that has it.</p>
        <div className="chips">
          {AVOID_GROUPS.map((g) => (
            <button className="chip" key={g.id} aria-pressed={avoid.includes(g.id)} onClick={() => toggle(g.id)}>{g.label}</button>
          ))}
        </div>
        <label className="label">
          One food you’d rather skip
          <select className="field" value="" onChange={(e) => e.target.value && toggle(e.target.value)}>
            <option value="">Choose a food</option>
            {AVOIDABLE_FOODS.filter((i) => !avoid.includes(avoidOne(i.id))).map((i) => (
              <option key={i.id} value={avoidOne(i.id)}>{i.name}</option>
            ))}
          </select>
        </label>
        {singles.length > 0 && (
          <div className="chips">
            {singles.map((id) => (
              <button className="chip" key={id} aria-pressed aria-label={`Stop avoiding ${avoidLabel(id)}`} onClick={() => toggle(id)}>{avoidLabel(id)} ×</button>
            ))}
          </div>
        )}
        <p role="status" className="error">{message}</p>
        <div className="panel warn small">
          <b>If you have an allergy, read every packet.</b> This goes by typical ingredients. It can’t know about traces
          or the brand you buy.
        </div>
      </div>
      <Foot>
        <button className="cta" onClick={() => { update({ setUp: true }); go('goal') }}>
          {state.setUp ? 'Save' : avoid.length ? 'Next: what matters today' : 'No, I eat everything'}
        </button>
      </Foot>
    </>
  )
}
