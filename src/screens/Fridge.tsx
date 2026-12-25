import { useRef, useState, type FormEvent } from 'react'
import { isAvoided } from '../engine/avoid'
import { getIngredient, INGREDIENTS, isFresh, USED_IN_RECIPES } from '../engine/data'
import { defaultGrams, gramsOf, MOST_GRAMS, readTyped, stepFor, type FridgeItem, type Typed } from '../engine/fridge'
import { inSentence, shortName } from '../engine/method'
import { joinWords } from '../engine/words'
import { newId } from '../state'
import { Count, Foot, Title } from '../ui/bits'
import type { ScreenProps } from './shared'

const FIRST_TAPS = ['eggs', 'chicken-breast', 'firm-tofu', 'tomato', 'spinach', 'cabbage', 'carrot', 'broccoli']
const freshTaps = [
  ...FIRST_TAPS,
  ...INGREDIENTS.filter((i) => USED_IN_RECIPES.has(i.id) && isFresh(i) && !i.askAtSetup && !FIRST_TAPS.includes(i.id)).map((i) => i.id),
]
const cupboardTaps = INGREDIENTS.filter(
  (i) => USED_IN_RECIPES.has(i.id) && !i.staple && !freshTaps.includes(i.id),
).map((i) => i.id)
const STAPLES = INGREDIENTS.filter((i) => i.staple).map((i) => shortName(i.id).toLowerCase())

const WEIGHED: Record<string, string> = { dry: 'dry weight', drained: 'drained weight', frozen: 'frozen weight' }

export function Fridge({ state, update, go }: ScreenProps) {
  const [text, setText] = useState('')
  const [unsure, setUnsure] = useState<Typed[]>([])
  const [message, setMessage] = useState('')
  const [more, setMore] = useState(false)
  const box = useRef<HTMLInputElement>(null)
  const { fridge, avoid } = state

  function add(entries: { id: string | null; typed: Typed }[]) {
    let next = fridge
    const said: string[] = []
    const added: string[] = []
    for (const { id, typed } of entries) {
      if (id && getIngredient(id).staple) {
        said.push(`I already assume you have ${shortName(id).toLowerCase()}.`)
        continue
      }
      const name = id ? getIngredient(id).name : typed.name.slice(0, 60)
      const same = next.find((f) => (id ? f.id === id : f.id === null && f.name.toLowerCase() === name.toLowerCase()))
      if (same) {
        const typedAmount = id && (typed.grams ?? typed.pieces) !== undefined
        if (typedAmount) next = next.map((f) => (f === same ? { ...f, grams: gramsOf(id, typed) } : f))
        said.push(typedAmount ? `${shortName(id)} changed to the new amount.` : `${name} is already on the list.`)
        continue
      }
      next = [...next, { key: newId(), id, name, grams: id ? gramsOf(id, typed) : 0, soon: false }]
      added.push(id ? inSentence(id) : name)
    }
    if (next !== fridge) update({ fridge: next })
    if (added.length > 0) said.unshift(`Added ${joinWords(added)}.`)
    setMessage(said.join(' '))
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const typed = readTyped(text)
    setUnsure((old) => [...old, ...typed.filter((t) => t.foods.length > 1)])
    add(typed.filter((t) => t.foods.length < 2).map((t) => ({ id: t.foods[0] ?? null, typed: t })))
    setText('')
    box.current?.focus()
  }

  const change = (item: FridgeItem, to: Partial<FridgeItem>) =>
    update({ fridge: fridge.map((f) => (f.key === item.key ? { ...f, ...to } : f)) })
  const tap = (id: string) => add([{ id, typed: { name: id, foods: [id], grams: defaultGrams(id) } }])
  const offer = (ids: string[]) => ids.filter((id) => !fridge.some((f) => f.id === id) && !isAvoided(id, avoid))
  const fresh = offer(freshTaps)

  return (
    <>
      <div className="body">
        <Title>What’s in your fridge?</Title>
        <form className="add" onSubmit={submit}>
          <input
            ref={box} className="field" aria-label="Add food, with commas between items" placeholder="300 g chicken, 4 eggs"
            autoComplete="off" enterKeyHint="done" maxLength={300} value={text} onChange={(e) => setText(e.target.value)}
          />
          <button>Add</button>
        </form>
        <p className="small" role="status">{message || 'Amounts are what you’d cook with: no shells, peel or bones.'}</p>

        {unsure.map((typed, n) => (
          <div className="panel stack" key={`${typed.name}${n}`}>
            <p><b>Which {typed.name}?</b></p>
            <div className="chips">
              {typed.foods.map((id) => (
                <button className="chip" key={id} onClick={() => { add([{ id, typed }]); setUnsure(unsure.filter((u) => u !== typed)) }}>
                  {getIngredient(id).name}
                </button>
              ))}
              <button className="chip" onClick={() => setUnsure(unsure.filter((u) => u !== typed))}>None of these</button>
            </div>
          </div>
        ))}

        {fridge.length > 0 && (
          <ul>
            {fridge.map((f) => {
              const food = f.id === null ? null : getIngredient(f.id)
              const piece = food?.gramsPerPiece
              return (
                <li className="item" key={f.key}>
                  <div>
                    <b>{f.name}</b>
                    {food === null ? <span className="small">Not in our recipes yet</span>
                      : !USED_IN_RECIPES.has(food.id) ? <span className="small">No recipe uses this yet</span>
                      : isAvoided(food.id, avoid) ? <span className="small">On your list of foods to avoid</span>
                      : (
                        <>
                          {WEIGHED[food.state] && <span className="small">{WEIGHED[food.state]}<br /></span>}
                          <button className="soon" aria-pressed={f.soon} onClick={() => change(f, { soon: !f.soon })}>
                            {f.soon ? '✓ Use soon' : 'Mark use soon'}
                          </button>
                        </>
                      )}
                  </div>
                  {food ? (
                    <Count
                      label={shortName(food.id)} unit={piece ? '' : 'g'} value={Math.round((f.grams / (piece ?? 1)) * 10) / 10}
                      step={piece ? 1 : stepFor(food.id)} min={piece ? 1 : 5} max={MOST_GRAMS / (piece ?? 1)}
                      onChange={(n) => change(f, { grams: n * (piece ?? 1) })}
                    />
                  ) : <span />}
                  <button className="x" aria-label={`Remove ${f.name}`} onClick={() => { update({ fridge: fridge.filter((o) => o.key !== f.key) }); setMessage(`Removed ${f.name}.`) }}>×</button>
                </li>
              )
            })}
          </ul>
        )}

        <h2>{fridge.length ? 'Anything else?' : 'Or tap to add'}</h2>
        <div className="chips">
          {(more ? fresh : fresh.slice(0, 8)).map((id) => (
            <button className="chip" key={id} onClick={() => tap(id)}>{shortName(id)}</button>
          ))}
          {!more && fresh.length > 8 && <button className="chip" onClick={() => setMore(true)}>Show more…</button>}
        </div>
        <h2>In the cupboard?</h2>
        <div className="chips">
          {offer(cupboardTaps).map((id) => (
            <button className="chip" key={id} onClick={() => tap(id)}>{shortName(id)}</button>
          ))}
        </div>
        <p className="small">I assume you have {STAPLES.join(', ')}.</p>
      </div>
      <Foot>
        <button className="cta" onClick={() => go(state.setUp ? 'goal' : 'numbers')}>
          {fridge.length ? (state.setUp ? 'Next: what matters today' : 'Next: your numbers') : 'Skip, my fridge is empty'}
        </button>
      </Foot>
    </>
  )
}
