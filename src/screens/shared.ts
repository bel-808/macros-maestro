import type { FridgeItem } from '../engine/fridge'
import type { Suggestion } from '../engine/suggest'
import type { State } from '../state'

export interface ScreenProps {
  state: State
  update: (change: Partial<State>) => void
  /** Moves to another screen, such as `go('recipes')`. */
  go: (route: string) => void
}
export interface MealProps extends ScreenProps {
  open: Suggestion | null
  setOpen: (s: Suggestion) => void
}

export const usable = (fridge: FridgeItem[]) => fridge.filter((f) => f.id !== null && f.grams > 0)
export const portionsText = (n: number) => `${n} portion${n === 1 ? '' : 's'}`
