import { useState } from 'react'
import { findRecipe } from '../engine/data'
import { mealName } from '../engine/method'
import { shareText } from '../engine/verify'
import type { Cooked } from '../state'
import { photoOf } from '../photos'
import { AI_PHOTO, Foot, Photo, Title } from '../ui/bits'
import type { ScreenProps } from './shared'

interface Props extends ScreenProps {
  record: Cooked
}

export function Done({ state, update, go, record, onUndo }: Props & { onUndo?: () => void }) {
  const recipe = findRecipe(record.recipeId)!
  const answer = (worked: boolean) => {
    update({ cooked: state.cooked.map((c) => (c.uid === record.uid ? { ...c, worked } : c)) })
    go(`result/${record.uid}`)
  }
  return (
    <>
      <Photo meal={record} className="hero" />
      <div className="body">
        <Title>Dinner’s ready. Sit down.</Title>
        <p>I’ve taken what you used out of your fridge. Used a different amount, or bought a bigger pack? <button className="link" onClick={() => go('fridge')}>Correct my fridge</button></p>
        {onUndo && <button className="second" onClick={onUndo}>Undo, I haven’t cooked it</button>}
        {recipe.storage.fridgeDays === 0
          ? <p className="panel warn">Eat this at once. Don’t keep leftovers.</p>
          : record.portions > 1 && <p className="panel warn">Chill the other portions within {recipe.storage.chillWithinMinutes} minutes. They keep up to {recipe.storage.fridgeDays} day{recipe.storage.fridgeDays === 1 ? '' : 's'} in the fridge. {recipe.storage.notes}</p>}
        <h2>Did it work?</h2>
        <div className="two">
          <button className="second" onClick={() => answer(true)}>Yes</button>
          <button className="second" onClick={() => answer(false)}>Needs a fix</button>
        </div>
        {photoOf(record) && <p className="ai">{AI_PHOTO}</p>}
      </div>
      <Foot><button className="cta" onClick={() => go('list')}>Skip</button></Foot>
    </>
  )
}

export function ResultNote({ state, update, go, record }: Props) {
  const [shared, setShared] = useState('')
  const change = (to: Partial<Cooked>) =>
    update({ cooked: state.cooked.map((c) => (c.uid === record.uid ? { ...c, ...to } : c)) })
  const text = shareText(record)

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ text })
        setShared('Shared. Thank you.')
      } catch (e) {
        // Closing the share sheet is not a failure.
        if ((e as Error).name !== 'AbortError') await copy()
      }
    } else await copy()
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setShared('Copied. Paste it into a message to us.')
    } catch {
      setShared('I couldn’t copy it. Please select the text above and copy it.')
    }
  }

  return (
    <>
      <div className="body">
        <Title>{record.worked === null ? 'Did it work?' : record.worked ? 'Good to know.' : 'What needs fixing?'}</Title>
        <p>{mealName(findRecipe(record.recipeId)!, record.picks)} <span className="badge">✓ You cooked this</span></p>
        <div className="seg" role="group" aria-label="Did it work?">
          <button aria-pressed={record.worked === true} onClick={() => change({ worked: true })}>Yes</button>
          <button aria-pressed={record.worked === false} onClick={() => change({ worked: false })}>Needs a fix</button>
        </div>
        <label className="label">
          Note, if you like
          <textarea className="field" rows={4} maxLength={300} value={record.note} placeholder="Were the times right? Did you change anything?" onChange={(e) => change({ note: e.target.value })} />
        </label>
        <p className="small">Your answer stays on this device unless you share it. Sharing sends only this:</p>
        <p className="panel share">{text}</p>
        <button className="second" onClick={share}>Share my result</button>
        <p role="status">{shared}</p>
      </div>
      <Foot><button className="cta" onClick={() => go('list')}>Done</button></Foot>
    </>
  )
}
