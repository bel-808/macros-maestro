import { useState } from 'react'
import { MACRO_KEYS } from '../engine/nutrition'
import { checkTargets, enteredKeys, type TargetProblem } from '../engine/rules'
import type { MacroKey, Targets } from '../engine/types'
import { EMPTY } from '../state'
import { Foot, Title } from '../ui/bits'
import type { ScreenProps } from './shared'

const NAMES: Record<MacroKey, string> = { kcal: 'Calories (kcal)', protein: 'Protein (g)', carbs: 'Carbs (g)', fat: 'Fat (g)' }

const CONDITIONS = [
  'I’m under 18.',
  'I’m pregnant or breastfeeding.',
  'I have, or have had, an eating disorder.',
  'I have kidney disease.',
  'I have diabetes and take insulin or other medicine that lowers blood sugar.',
  'I have another condition with a prescribed diet.',
]

export function Numbers(props: ScreenProps) {
  const { state, update } = props
  if (state.targetsAllowed === null)
    return (
      <>
        <div className="body">
          <Title>Do any of these apply to you?</Title>
          <ul className="bullets stack">{CONDITIONS.map((c) => <li key={c}>{c}</li>)}</ul>
          <p className="small">
            Macro targets need a professional’s advice in these cases, so I’d show you recipes without them. I don’t
            ask which one, and your answer stays on this device.
          </p>
        </div>
        <Foot>
          <div className="two">
            <button className="cta" onClick={() => update({ targetsAllowed: false, hideNumbers: true })}>Yes, or not sure</button>
            <button className="cta" onClick={() => update({ targetsAllowed: true })}>None of these</button>
          </div>
        </Foot>
      </>
    )
  return state.targetsAllowed ? <TargetForm {...props} /> : <NoTargets {...props} />
}

function NoTargets({ state, update, go }: ScreenProps) {
  return (
    <>
      <div className="body">
        <Title>We’ll skip the targets.</Title>
        <p>You’ll get recipes at their usual amounts, sorted by what’s in your fridge. Your doctor or dietitian can help you with numbers.</p>
        <HideNumbers {...{ state, update }} />
        <button className="link" onClick={() => update({ targetsAllowed: null })}>Change my answer</button>
        <Clear {...{ state, update, go }} />
      </div>
      <NextFoot {...{ state, go }} onNext={() => true} />
    </>
  )
}

function TargetForm({ state, update, go }: ScreenProps) {
  const [typed, setTyped] = useState<Record<MacroKey, string>>(() =>
    Object.fromEntries(MACRO_KEYS.map((k) => [k, state.targets[k]?.toString() ?? ''])) as Record<MacroKey, string>)
  const [problems, setProblems] = useState<TargetProblem[]>([])

  const read = (): Targets => {
    const targets: Targets = {}
    for (const key of MACRO_KEYS) {
      const n = Math.round(Number(typed[key]))
      if (typed[key].trim() !== '' && Number.isFinite(n) && n >= 0) targets[key] = n
    }
    return targets
  }
  function next(): boolean {
    const targets = read()
    const found = enteredKeys(targets).length === 0 ? [] : checkTargets(targets)
    setProblems(found)
    if (found.length > 0) return false
    update({ targets })
    return true
  }
  const empty = enteredKeys(read()).length === 0

  return (
    <>
      <div className="body">
        <Title>What are you aiming for per meal?</Title>
        <p>Copy it from your tracker if you have one. One number is enough. Leave the rest empty.</p>
        <div className="fields">
          {MACRO_KEYS.map((key) => {
            const problem = problems.find((p) => p.key === key)
            return (
              <label key={key}>
                {NAMES[key]}
                <input
                  className="field" type="number" inputMode="numeric" min={0} max={1000} value={typed[key]}
                  aria-invalid={problem ? true : undefined} aria-describedby={problem ? 'problems' : undefined}
                  onChange={(e) => { setTyped({ ...typed, [key]: e.target.value }); setProblems([]) }}
                />
              </label>
            )
          })}
        </div>
        <div id="problems" role="alert" className="stack">
          {problems.map((p) => <p className="error" key={p.key}>{p.message}</p>)}
        </div>
        <p className="small">I plan meals of 300 to 1,000 calories. The recipes are estimates and not medical advice.</p>
        <HideNumbers {...{ state, update }} />
        <button className="link" onClick={() => update({ targetsAllowed: null })}>Go back to the health question</button>
        <Clear {...{ state, update, go }} />
      </div>
      <NextFoot {...{ state, go }} onNext={next} label={empty ? 'Skip the numbers for now' : undefined} />
    </>
  )
}

function NextFoot({ state, go, onNext, label }: Pick<ScreenProps, 'state' | 'go'> & { onNext: () => boolean; label?: string }) {
  return (
    <Foot>
      <button className="cta" onClick={() => onNext() && go(state.setUp ? 'goal' : 'avoid')}>
        {label ?? (state.setUp ? 'Save' : 'Next: foods to avoid')}
      </button>
    </Foot>
  )
}

function HideNumbers({ state, update }: Pick<ScreenProps, 'state' | 'update'>) {
  return (
    <label className="switch">
      <input type="checkbox" checked={state.hideNumbers} onChange={(e) => update({ hideNumbers: e.target.checked })} />
      Hide calories and macros everywhere
    </label>
  )
}

function Clear({ state, update, go }: ScreenProps) {
  const [sure, setSure] = useState(false)
  if (!sure) return <button className="link" onClick={() => setSure(true)}>Clear everything I’ve entered</button>
  return (
    <div className="panel stack" role="group" aria-label="Clear everything">
      <p>This removes your fridge, numbers, foods to avoid, meals and notes from this device{state.sync && ' and your account'}. You can’t undo it.</p>
      <div className="two">
        <button className="second" onClick={() => setSure(false)}>Keep it</button>
        <button className="second" onClick={() => { update(EMPTY); go('welcome') }}>Clear it all</button>
      </div>
    </div>
  )
}
