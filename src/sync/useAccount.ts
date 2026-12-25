import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { ACCOUNT, CONSENT_WORDING } from '../config'
import { EMPTY, loadState, saveState, type State } from '../state'
import { same } from './merge'
import type { Connection } from './supabase'
import { catchUp, sync, type User } from './sync'

const AUTH_KEY = 'fridge-app-auth'
const AGREED_KEY = 'fridge-app-agreed'
const SAVE_DELAY = 1500

export type AccountStatus = 'out' | 'working' | 'saved' | 'offline'
export interface Account {
  /** False when no Supabase project is set up. The app then never mentions accounts. */
  available: boolean
  status: AccountStatus
  email: string | null
  problem: string
  signIn: (saveAvoid: boolean) => Promise<void>
  /** False when the latest changes could not be saved first. Then ask, and pass `force`. */
  signOut: (force?: boolean) => Promise<boolean>
  setSaveAvoid: (on: boolean) => Promise<void>
  deleteAccount: () => Promise<boolean>
}

/** Read once, before the router tidies the address. */
const start = new URLSearchParams(window.location.search)
const failedSignIn = start.has('error')
// Come back from Google to the account screen. The code stays until Supabase has used it.
if (ACCOUNT && (failedSignIn || start.has('code')))
  window.history.replaceState(null, '', `${window.location.pathname}${failedSignIn ? '' : window.location.search}#/account`)

const stored = (key: string): string | null => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

let connection: Promise<Connection> | null = null
const load = () =>
  (connection ??= import('./supabase')
    .then(({ connect }) => connect(ACCOUNT!.url, ACCOUNT!.key, AUTH_KEY))
    .catch((e: unknown) => {
      connection = null
      throw e
    }))

export function useAccount(state: State, setState: Dispatch<SetStateAction<State>>): Account {
  const available = ACCOUNT !== null
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AccountStatus>(
    available && (start.has('code') || stored(AUTH_KEY)) ? 'working' : 'out',
  )
  const [problem, setProblem] = useState(failedSignIn ? 'You weren’t signed in. Please try again if you’d like to.' : '')
  const latest = useRef(state)
  latest.current = state
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  /** One at a time, so that two saves from this device never race each other. */
  const save = useCallback((who: User, saveAvoid?: boolean): Promise<boolean> => {
    const run = queue.current.then(async () => {
      setStatus('working')
      try {
        const { remote, agree, hasAgreed, auth } = await load()
        const before = latest.current
        let choice = saveAvoid
        if (before.sync?.userId !== who.id) {
          const answer = JSON.parse(stored(AGREED_KEY) ?? 'null') as { avoid: boolean } | null
          if (answer) {
            await agree('account', true, CONSENT_WORDING)
            if (answer.avoid) {
              await agree('avoid', true, CONSENT_WORDING)
              choice = true
            }
          } else if (!(await hasAgreed())) {
            await auth.signOut({ scope: 'local' })
            return false
          }
        }
        const synced = await sync(remote, who, before, choice)
        localStorage.removeItem(AGREED_KEY)
        setState((now) => {
          const next = catchUp(before, now, synced)
          return same(next, now) ? now : next
        })
        setStatus('saved')
        return true
      } catch {
        // Entries are still on this device. The next change or visit tries again.
        setStatus('offline')
        return false
      }
    })
    queue.current = run
    return run
  }, [setState])

  // Pick up an existing sign-in, or finish one that has just come back from Google.
  useEffect(() => {
    if (!available || !(start.has('code') || stored(AUTH_KEY))) return
    let stop = () => {}
    let left = false
    load().then(({ auth }) => {
      if (left) return
      const { data } = auth.onAuthStateChange((event, session) => {
        if (session) setUser((u) => (u?.id === session.user.id ? u : { id: session.user.id, email: session.user.email ?? '' }))
        else {
          setUser(null)
          setStatus('out')
          if (event === 'INITIAL_SESSION' && start.has('code')) setProblem('Sign-in didn’t finish. Please try again.')
          // Signed out in another tab: that tab has already cleared the entries.
          if (event === 'SIGNED_OUT') setState((now) => (now.sync && !loadState().sync ? loadState() : now))
        }
      })
      stop = () => data.subscription.unsubscribe()
    }).catch(() => setStatus('offline'))
    return () => {
      left = true
      stop()
    }
  }, [available, setState])

  // Save soon after each change, and look for changes from other devices on return.
  const { sync: saved, askAvoid: _, targetsAllowed: __, hideNumbers: ___, ...shared } = state
  const content = JSON.stringify(shared)
  const first = user !== null && saved?.userId !== user.id
  useEffect(() => {
    if (!user) return
    const timer = setTimeout(() => void save(user), first ? 0 : SAVE_DELAY)
    return () => clearTimeout(timer)
  }, [user, first, content, save])
  useEffect(() => {
    if (!user) return
    const again = () => document.visibilityState === 'visible' && void save(user)
    document.addEventListener('visibilitychange', again)
    window.addEventListener('online', again)
    return () => {
      document.removeEventListener('visibilitychange', again)
      window.removeEventListener('online', again)
    }
  }, [user, save])

  async function leave() {
    const { auth } = await load()
    setUser(null)
    await queue.current
    setState(EMPTY)
    // Clear storage now, so that other tabs see it empty when they hear of the sign-out.
    saveState(EMPTY)
    await auth.signOut({ scope: 'local' })
    setStatus('out')
  }

  return {
    available,
    status,
    email: user?.email ?? null,
    problem,
    async signIn(saveAvoid) {
      setProblem('')
      try {
        localStorage.setItem(AGREED_KEY, JSON.stringify({ avoid: saveAvoid }))
        await (await load()).signIn()
      } catch {
        setProblem('I couldn’t reach the sign-in page. Please check your connection and try again.')
      }
    },
    async signOut(force = false) {
      if (!user) return true
      if (!force && !(await save(user))) return false
      await leave()
      return true
    },
    async setSaveAvoid(on) {
      if (!user) return
      setProblem('')
      try {
        await (await load()).agree('avoid', on, CONSENT_WORDING)
        if (await save(user, on)) return
      } catch {
        // Falls through to the message below.
      }
      setProblem('That change wasn’t saved. Please check your connection and try again.')
    },
    async deleteAccount() {
      setProblem('')
      try {
        await (await load()).deleteAccount()
      } catch {
        setProblem('Your account wasn’t deleted. Please check your connection and try again.')
        return false
      }
      await leave()
      return true
    },
  }
}
