import { describe, expect, it } from 'vitest'
import { RECIPES } from '../src/engine/data'
import { currentFingerprint } from '../src/engine/verify'
import { EMPTY, readState, type Meal, type State } from '../src/state'
import { entriesOf, type Entries } from '../src/sync/merge'
import { catchUp, sync, type Remote, type Row } from '../src/sync/sync'

const ann = { id: 'ann', email: 'ann@example.com' }
const food = (id: string, grams: number) => ({ key: id, id, name: id === 'eggs' ? 'Eggs' : 'Tomato', grams, soon: false })
const recipe = RECIPES.find((r) => r.id === 'tomato-egg-stir-fry')!
const meal: Meal = {
  uid: 'm1', recipeId: recipe.id, fingerprint: currentFingerprint(recipe.id)!, portions: 1,
  picks: recipe.starters[0]!.picks, lines: [{ ingredientId: 'eggs', grams: 150, optional: false }],
}
const phone: State = { ...EMPTY, setUp: true, fridge: [food('eggs', 200)], targets: { protein: 40 }, targetsAllowed: true, hideNumbers: true }

/** The account's row, kept the way the database keeps it: as JSON, with its keys reordered. */
class Fake implements Remote {
  row: Row | null = null
  writes = 0
  beforeWrite: (() => void) | null = null
  private keep(data: Entries, avoid: string[] | null, revision: number) {
    const sorted = (_: string, v: unknown) =>
      v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v
    this.row = { data: JSON.parse(JSON.stringify(data, sorted)), avoid: avoid && [...avoid], revision }
    this.writes++
  }
  private interrupt() {
    const run = this.beforeWrite
    this.beforeWrite = null
    run?.()
  }
  pull = async () => this.row
  insert = async (data: Entries, avoid: string[] | null) => {
    this.interrupt()
    if (this.row) return false
    this.keep(data, avoid, 1)
    return true
  }
  update = async (revision: number, data: Entries, avoid: string[] | null) => {
    this.interrupt()
    if (this.row?.revision !== revision) return false
    this.keep(data, avoid, revision + 1)
    return true
  }
}
const ids = (s: { fridge: State['fridge'] }) => s.fridge.map((f) => f.id).sort()

describe('the first sign-in', () => {
  it('sends what is on the phone, but never the private settings', async () => {
    const account = new Fake()
    const after = await sync(account, ann, { ...phone, avoid: ['egg-free-wish'] })
    expect(after.fridge).toEqual(phone.fridge)
    expect(Object.keys(account.row!.data as object).sort()).toEqual(['cooked', 'fridge', 'meals', 'ranking', 'setUp', 'targets'])
    expect(JSON.stringify(account.row)).not.toMatch(/targetsAllowed|hideNumbers|egg-free-wish|ann@/)
  })
  it('adds the phone to an account that already has entries, and loses neither', async () => {
    const account = new Fake()
    await sync(account, ann, { ...EMPTY, fridge: [food('tomato', 500), food('eggs', 50)], targets: { kcal: 600 }, meals: [meal] })
    const after = await sync(account, ann, phone)
    expect(ids(after)).toEqual(['eggs', 'tomato'])
    expect(after.fridge.find((f) => f.id === 'eggs')!.grams).toBe(200)
    expect(after.targets).toEqual({ protein: 40 })
    expect(after.meals).toHaveLength(1)
    expect(after.hideNumbers).toBe(true)
  })
  it('does not mix in entries that belong to someone else’s account', async () => {
    const anns = await sync(new Fake(), ann, { ...phone, avoid: ['egg'] })
    const ben = new Fake()
    const after = await sync(ben, { id: 'ben', email: 'ben@example.com' }, anns)
    expect(after).toMatchObject({ fridge: [], avoid: [], targetsAllowed: null })
    expect(JSON.stringify(ben.row)).not.toContain('eggs')
  })
})

describe('foods to avoid', () => {
  it('go to the account only after a yes, and come off again after a no', async () => {
    const account = new Fake()
    let device = await sync(account, ann, { ...phone, avoid: ['egg'] })
    expect(account.row!.avoid).toBeNull()
    device = await sync(account, ann, device, true)
    expect(account.row!.avoid).toEqual(['egg'])
    device = await sync(account, ann, device)
    expect(account.row!.avoid).toEqual(['egg'])
    device = await sync(account, ann, device, false)
    expect(account.row!.avoid).toBeNull()
    expect(device.avoid).toEqual(['egg'])
  })
  it('make a new device ask when the account does not hold them', async () => {
    const account = new Fake()
    await sync(account, ann, phone)
    expect((await sync(account, ann, EMPTY)).askAvoid).toBe(true)
    expect((await sync(account, ann, { ...EMPTY, avoid: ['milk'] })).askAvoid).toBe(false)
  })
  it('reach a new device when saved, and remove picked meals that contain them', async () => {
    const account = new Fake()
    await sync(account, ann, { ...phone, avoid: ['egg'] }, true)
    const after = await sync(account, ann, { ...EMPTY, avoid: ['milk'], meals: [meal] })
    expect(after.avoid.sort()).toEqual(['egg', 'milk'])
    expect(after.askAvoid).toBe(false)
    expect(after.meals).toEqual([])
  })
})

describe('two devices', () => {
  async function pair() {
    const account = new Fake()
    const a = await sync(account, ann, { ...phone, fridge: [food('eggs', 200), food('tomato', 500)] })
    const b = await sync(account, ann, EMPTY)
    return { account, a, b }
  }
  it('pass on changes and removals', async () => {
    const { account, a, b } = await pair()
    await sync(account, ann, { ...a, fridge: [food('eggs', 100)] })
    expect((await sync(account, ann, b)).fridge).toEqual([food('eggs', 100)])
  })
  it('keep changes made on both sides', async () => {
    const { account, a, b } = await pair()
    await sync(account, ann, { ...a, fridge: [food('eggs', 100), food('tomato', 500)] })
    const after = await sync(account, ann, { ...b, fridge: [food('eggs', 200), food('tomato', 300)] })
    expect(after.fridge.map((f) => f.grams)).toEqual([100, 300])
  })
  it('do not overwrite each other when they save at the same moment', async () => {
    const { account, a, b } = await pair()
    account.beforeWrite = () => void account.update(account.row!.revision, entriesOf({ ...a, targets: { protein: 55 } }), null)
    const after = await sync(account, ann, { ...b, fridge: [food('eggs', 200)] })
    expect(after).toMatchObject({ targets: { protein: 55 }, fridge: [food('eggs', 200)] })
  })
  it('write nothing when nothing changed', async () => {
    const { account, a } = await pair()
    const writes = account.writes
    await sync(account, ann, a)
    expect(account.writes).toBe(writes)
  })
})

describe('staying in step', () => {
  it('keeps what was typed while saving was under way', async () => {
    const account = new Fake()
    const after = await sync(account, ann, phone)
    const typed = { ...phone, fridge: [...phone.fridge, food('tomato', 100)], targetsAllowed: false }
    const now = catchUp(phone, typed, after)
    expect(ids(now)).toEqual(['eggs', 'tomato'])
    expect(now.targetsAllowed).toBe(false)
    expect(now.sync).toEqual(after.sync)
  })
  it('clears the account after "clear everything", but not after storage was lost', async () => {
    const account = new Fake()
    const device = await sync(account, ann, phone)
    expect((await sync(account, ann, readState('broken'))).fridge).toHaveLength(1)
    expect((await sync(account, ann, { ...EMPTY, sync: device.sync })).fridge).toHaveLength(0)
    expect(account.row!.data).toMatchObject({ fridge: [], targets: {} })
  })
  it('remembers the last save across a reload', async () => {
    const device = await sync(new Fake(), ann, { ...phone, avoid: ['egg'], meals: [] }, true)
    expect(readState(JSON.stringify(device))).toEqual(device)
  })
})
