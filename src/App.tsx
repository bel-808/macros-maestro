import { useEffect, useState } from 'react'
import { ACCOUNT, APP_NAME } from './config'
import { stockOf, withStock } from './engine/fridge'
import { useUp } from './engine/shopping'
import type { Suggestion } from './engine/suggest'
import { WELCOME_PHOTO } from './photos'
import { EMPTY, loadState, newId, saveState, today, type Meal, type State } from './state'
import { Done, ResultNote } from './screens/After'
import { Account, Privacy } from './screens/Account'
import { Avoid } from './screens/Avoid'
import { Cook } from './screens/Cook'
import { Fridge } from './screens/Fridge'
import { Goal } from './screens/Goal'
import { List } from './screens/List'
import { MealDetail } from './screens/MealDetail'
import { Numbers } from './screens/Numbers'
import { Recipes } from './screens/Recipes'
import type { ScreenProps } from './screens/shared'
import { useAccount } from './sync/useAccount'
import { AI_PHOTO, Foot, Title } from './ui/bits'

/** The address after # decides the screen, so the phone's back button works. */
const readRoute = () => window.location.hash.replace(/^#\/?/, '')

function useRoute(): [string, (to: string, replace?: boolean) => void] {
  const [route, setRoute] = useState(readRoute)
  useEffect(() => {
    const changed = () => setRoute(readRoute())
    window.addEventListener('hashchange', changed)
    return () => window.removeEventListener('hashchange', changed)
  }, [])
  const go = (to: string, replace = false) => {
    if (replace) window.history.replaceState(null, '', `#/${to}`)
    else window.location.hash = `/${to}`
    setRoute(to)
  }
  return [route, go]
}

/** Where Back leads. A fixed parent is easier to predict than browser history. */
const PARENT: Record<string, string> = {
  numbers: 'fridge', avoid: 'numbers', goal: 'fridge', recipes: 'goal', meal: 'recipes', list: 'recipes', cook: 'list', result: 'list', done: 'list',
  ...(ACCOUNT ? { account: 'fridge', privacy: 'account' } : {}),
}

function Welcome({ go }: ScreenProps) {
  return (
    <>
      <span className={`photo hero ${WELCOME_PHOTO ? '' : 'none'}`}>{WELCOME_PHOTO ? <img src={WELCOME_PHOTO} alt="" /> : 'Photo to come'}</span>
      <div className="body bottom">
        <Title>Dinner’s in there somewhere.</Title>
        <p>Tell me what you’ve got. I’ll find a meal that fits your macros.</p>
        <p className="small">{ACCOUNT ? 'No account needed. What you enter stays on this device unless you sign in.' : 'No account. What you enter stays on this device.'}</p>
      </div>
      <Foot>
        <button className="cta" onClick={() => go('fridge')}>Look in my fridge</button>
        {ACCOUNT && <button className="link centre" onClick={() => go('account')}>I already have an account</button>}
        {WELCOME_PHOTO && <p className="ai">{AI_PHOTO}</p>}
      </Foot>
    </>
  )
}

export function App() {
  const [state, setState] = useState<State>(loadState)
  const [saved, setSaved] = useState(true)
  const [route, go] = useRoute()
  const [open, setOpen] = useState<Suggestion | null>(null)
  const [undo, setUndo] = useState<{ uid: string; before: Pick<State, 'fridge' | 'meals'> } | null>(null)

  const account = useAccount(state, setState)
  useEffect(() => setSaved(saveState(state)), [state])
  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would try to call.
    window.scrollTo(0, 0)
  }, [route])

  const update = (change: Partial<State>) => setState((s) => {
      if (change !== EMPTY) return { ...s, ...change }
      // Clearing while signed in also clears the account, so remember what it held.
      return s.sync ? { ...EMPTY, sync: s.sync } : EMPTY
    })
  const [name = '', id = '', step = '0'] = route.split('/')
  const props: ScreenProps = { state, update, go }

  function cooked(meal: Meal) {
    const { uid, recipeId, fingerprint, picks, lines, portions } = meal
    const record = { uid: newId(), recipeId, fingerprint, picks, lines, portions, date: today(), worked: null, note: '' }
    setUndo({ uid: record.uid, before: { fridge: state.fridge, meals: state.meals } })
    update({
      fridge: withStock(state.fridge, useUp(stockOf(state.fridge), [meal])),
      meals: state.meals.filter((m) => m.uid !== uid),
      cooked: [...state.cooked, record],
    })
    go(`done/${record.uid}`, true)
  }
  function undoCooked() {
    if (!undo) return
    update({ ...undo.before, cooked: state.cooked.filter((c) => c.uid !== undo.uid) })
    setUndo(null)
    go('list', true)
  }

  const meal = state.meals.find((m) => m.uid === id)
  const record = state.cooked.find((c) => c.uid === id)
  const home = state.fridge.length > 0 || state.setUp ? 'fridge' : 'welcome'
  // An address that no longer leads anywhere, such as a meal that was removed.
  const lost =
    name === '' ? home
      : name === 'meal' && !open ? 'recipes'
      : (name === 'cook' && !meal) || ((name === 'done' || name === 'result') && !record) ? 'list'
      : null
  // On a new device, ask what the account doesn't hold before showing any meal.
  const choosing = name === 'goal' || name === 'recipes' || name === 'meal'
  const ask = !choosing ? null
    : state.targetsAllowed === null && Object.keys(state.targets).length > 0 ? 'numbers'
    : state.askAvoid ? 'avoid'
    : null
  const missing = !(name in PARENT) && name !== 'fridge' && name !== 'welcome'
  const goTo = ask ?? lost ?? (missing ? home : null)
  useEffect(() => {
    if (goTo) go(goTo, true)
  }, [goTo])
  if (goTo) return null

  const stepNumber = Math.max(0, Math.floor(Number(step)) || 0)
  const back = name === 'cook' && stepNumber > 0 ? `cook/${id}/${stepNumber - 1}` : name === 'fridge' ? 'welcome' : PARENT[name]
  const overPhoto = name === 'welcome' || name === 'meal' || name === 'done'

  const screen = {
    welcome: () => <Welcome {...props} />,
    fridge: () => <Fridge {...props} />,
    numbers: () => <Numbers key={String(state.targetsAllowed)} {...props} />,
    avoid: () => <Avoid {...props} />,
    goal: () => <Goal {...props} />,
    recipes: () => <Recipes {...props} open={open} setOpen={setOpen} />,
    meal: () => <MealDetail {...props} open={open} setOpen={setOpen} />,
    list: () => <List {...props} />,
    cook: () => <Cook {...props} meal={meal!} step={stepNumber} onCooked={cooked} />,
    done: () => <Done {...props} record={record!} onUndo={undo?.uid === id ? undoCooked : undefined} />,
    account: () => <Account {...props} account={account} />,
    privacy: () => <Privacy go={go} />,
    result: () => <ResultNote {...props} record={record!} />,
  }[name]!

  return (
    <div className="app">
      <header className={`bar ${overPhoto ? 'over-photo' : ''}`}>
        <b>{APP_NAME}</b>
        {back && <button onClick={() => go(back)}>Back</button>}
        {account.available && (name === 'fridge' || name === 'goal' || name === 'list') && (
          <button onClick={() => go('account')}>{account.email ? 'Account' : 'Sign in'}</button>
        )}
        {name !== 'list' && name !== 'welcome' && (state.meals.length > 0 || state.cooked.length > 0) && (
          <button onClick={() => go('list')}>My meals{state.meals.length > 0 && ` (${state.meals.length})`}</button>
        )}
      </header>
      {!saved && <p className="panel warn small" role="status">This browser won’t let me save, so your entries will be gone when you close this page.</p>}
      <main className={`screen on-${name}`} key={route}>{screen()}</main>
    </div>
  )
}
