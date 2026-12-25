export interface Macros {
  kcal: number
  protein: number
  carbs: number
  fat: number
}
export type MacroKey = keyof Macros

export interface Ingredient {
  id: string
  name: string
  aliases: string[]
  state: string
  /** Fibre is null where the source has no figure. That means unknown, not zero. */
  per100g: Macros & { fibre: number | null }
  /** Null means nobody has checked, which the app treats as "contains everything". */
  allergens: string[] | null
  allergenCheckLabel: boolean
  dietTags: string[]
  /** Assumed to be in every kitchen. Counts toward macros, never toward shopping. */
  staple: boolean
  askAtSetup: boolean
  closestMatchOnly: boolean
  gramsPerPiece?: number
  note?: string
  source: { database: string; fdcId: number; description: string; url: string; retrieved: string }
}

export interface Amount {
  ingredientId: string
  grams: number
  minGrams: number
  maxGrams: number
  stepGrams: number
}
export interface SlotOption extends Amount {
  vars: Record<string, string>
  /** Total time for the dish when this option is chosen. Replaces the recipe's minutes. */
  minutes?: number
}
export interface Slot {
  id: string
  label: string
  required: boolean
  options: SlotOption[]
}
export interface Step {
  text: string
  minutes: number
  when?: { slot: string; in?: string[] }
}
export interface Recipe {
  id: string
  name: string
  storageType: string
  portionsMin: number
  portionsMax: number
  minutes: number
  equipment: string[]
  testStatus: string
  /** Something that must happen well before cooking starts. */
  planAhead?: string
  slots: Slot[]
  fixed: (Amount & { optional: boolean })[]
  steps: Step[]
  storage: {
    fridgeDays: number
    freezerMonths: number | null
    chillWithinMinutes: number
    reheat: string
    notes: string
  }
  starters: { name: string; picks: Record<string, string>; testStatus: string }[]
  references: { title: string; url: string }[]
}

/** One ingredient of a meal, in grams for one portion. */
export interface Line {
  ingredientId: string
  grams: number
  /** Used if it is in the fridge, and never put on the shopping list. */
  optional: boolean
}

/** One exact version of a recipe: the ingredients chosen and how much of each. */
export interface Version {
  recipeId: string
  /** Slot id to ingredient id. Empty optional slots are left out. */
  picks: Record<string, string>
  lines: Line[]
}

/** The numbers a person is aiming for. Anything left out is not checked. */
export type Targets = Partial<Macros>
