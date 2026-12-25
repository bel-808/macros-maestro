import { EMPTY, readState, type State } from '../state'
import { entriesOf, mergeAvoid, mergeEntries, same, withoutAvoided, type Entries } from './merge'

export interface Row {
  data: unknown
  /** Null when the person has not agreed to save foods to avoid. */
  avoid: unknown
  revision: number
}

/** The account's one row. Writers return false when another device saved first. */
export interface Remote {
  pull: () => Promise<Row | null>
  insert: (data: Entries, avoid: string[] | null) => Promise<boolean>
  update: (revision: number, data: Entries, avoid: string[] | null) => Promise<boolean>
}
export interface User {
  id: string
  email: string
}

const TRIES = 5

/**
 * Brings this device and the account to the same entries, and returns them.
 * `saveAvoid` is given only when the person has just answered that question.
 */
export async function sync(remote: Remote, user: User, device: State, saveAvoid?: boolean): Promise<State> {
  // Entries from another person's account must never move into this one.
  const local = device.sync && device.sync.userId !== user.id ? EMPTY : device
  const agreed = local.sync
  for (let i = 0; i < TRIES; i++) {
    const row = await remote.pull()
    const saved = row && readState(JSON.stringify({ ...(row.data as object), avoid: row.avoid }))
    const keepsAvoid = saveAvoid ?? (row !== null && row.avoid !== null)

    let next: State = local
    if (saved) {
      next = { ...next, ...mergeEntries(agreed?.base ?? entriesOf(EMPTY), entriesOf(local), entriesOf(saved)) }
      if (row.avoid !== null) next = { ...next, avoid: mergeAvoid(agreed?.avoid ?? [], local.avoid, saved.avoid) }
      // The account has entries but no avoid list, so this device must ask.
      if (!agreed && row.avoid === null && local.avoid.length === 0) next = { ...next, askAvoid: true }
    }
    next = withoutAvoided(next)

    const entries = entriesOf(next)
    const avoid = keepsAvoid ? next.avoid : null
    const upToDate = row !== null && same(entries, row.data) && same(avoid, row.avoid)
    if (upToDate || (await (row ? remote.update(row.revision, entries, avoid) : remote.insert(entries, avoid))))
      return { ...next, sync: { userId: user.id, email: user.email, base: entries, avoid } }
  }
  throw new Error('Another device kept saving at the same time')
}

/** Adds what the person changed on this device while `sync` was waiting for the network. */
export function catchUp(before: State, now: State, synced: State): State {
  if (now === before) return synced
  return withoutAvoided({
    ...synced,
    ...mergeEntries(entriesOf(before), entriesOf(now), entriesOf(synced)),
    avoid: mergeAvoid(before.avoid, now.avoid, synced.avoid),
    targetsAllowed: now.targetsAllowed,
    hideNumbers: now.hideNumbers,
    askAvoid: now.askAvoid === before.askAvoid ? synced.askAvoid : now.askAvoid,
  })
}
