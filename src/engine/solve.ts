import { getIngredient } from './data'
import { MACRO_KEYS, macrosOf } from './nutrition'
import { band, enteredKeys, matches, MEAL_KCAL, tolerance, withinLimits } from './rules'
import type { Amount, Line, Macros, Targets } from './types'

/*
 * Chooses grams for one meal. Plain arithmetic: the same input always gives
 * the same answer.
 *
 * Each ingredient can move between its smallest and largest amount in fixed
 * steps. The search lowers a score that is made of, in order of weight:
 * leaving the 300 to 1,000 calorie limits, leaving the allowed band around a
 * target, distance from the exact target, and distance from the usual recipe.
 */

export interface Part extends Amount {
  optional: boolean
}
export interface Portion {
  lines: Line[]
  macros: Macros
  matched: boolean
  score: number
}

const LIMIT_WEIGHT = 1000
const BAND_WEIGHT = 10
const OUTSIDE = 1
const TARGET_WEIGHT = 0.02
const USUAL_WEIGHT = 0.01
const MAX_ROUNDS = 40
/** Stops the full search on hopeless cases. Tests check that it still finds what exists. */
const MAX_LOOKS = 4000

export function solve(parts: Part[], targets: Targets | null, caps?: (number | undefined)[]): Portion {
  const goals = targets
    ? enteredKeys(targets).map((key) => ({
        index: MACRO_KEYS.indexOf(key),
        target: targets[key]!,
        gap: tolerance(key, targets[key]!),
        ...band(key, targets[key]!),
      }))
    : []

  const total = [0, 0, 0, 0]
  const vars = parts.map((part, i) => {
    const per100g = getIngredient(part.ingredientId).per100g
    const per = MACRO_KEYS.map((key) => (per100g[key] * part.stepGrams) / 100)
    const highest = Math.min(part.maxGrams, caps?.[i] ?? Infinity)
    const last = Math.max(0, Math.floor((highest - part.minGrams) / part.stepGrams + 1e-9))
    const usual = (part.grams - part.minGrams) / part.stepGrams
    const at = Math.min(last, Math.round(usual))
    const range = Math.max(1, (part.maxGrams - part.minGrams) / part.stepGrams)
    MACRO_KEYS.forEach((key, k) => {
      total[k]! += (per100g[key] * part.minGrams) / 100 + per[k]! * at
    })
    return { per, last, usual, at, range }
  })

  const macroScore = (a: number, b: number, c: number, d: number) => {
    const out = Math.max(0, MEAL_KCAL.min - a, a - MEAL_KCAL.max) / 30
    let score = LIMIT_WEIGHT * out * out
    for (const g of goals) {
      const value = g.index === 0 ? a : g.index === 1 ? b : g.index === 2 ? c : d
      const outside = Math.max(0, g.low - value, value - g.high) / g.gap
      const away = (value - g.target) / g.gap
      // The fixed part stops the search trading a near miss for a closer average.
      score += (outside > 1e-9 ? OUTSIDE : 0) + BAND_WEIGHT * outside * outside + TARGET_WEIGHT * away * away
    }
    return score
  }
  const usualScore = (v: (typeof vars)[number], at: number) => {
    const away = (at - v.usual) / v.range
    return USUAL_WEIGHT * away * away
  }
  // Runs many thousands of times per search, so it creates no arrays or objects.
  const scoreAfter = (i: number, di: number, j = i, dj = 0) => {
    const v = vars[i]!
    const w = vars[j]!
    const usual =
      usualScore(v, v.at + di) - usualScore(v, v.at) + (dj === 0 ? 0 : usualScore(w, w.at + dj) - usualScore(w, w.at))
    return (
      usual +
      macroScore(
        total[0]! + v.per[0]! * di + w.per[0]! * dj,
        total[1]! + v.per[1]! * di + w.per[1]! * dj,
        total[2]! + v.per[2]! * di + w.per[2]! * dj,
        total[3]! + v.per[3]! * di + w.per[3]! * dj,
      )
    )
  }
  const move = (moves: [number, number][]) => {
    for (const [i, delta] of moves) {
      vars[i]!.at += delta
      vars[i]!.per.forEach((per, k) => (total[k]! += per * delta))
    }
  }
  const free = vars.flatMap((v, i) => (v.last > 0 ? [i] : []))

  const isOutside = () =>
    total[0]! < MEAL_KCAL.min - 1e-9 ||
    total[0]! > MEAL_KCAL.max + 1e-9 ||
    goals.some((g) => total[g.index]! < g.low - 1e-9 || total[g.index]! > g.high + 1e-9)

  const settle = () => {
    for (let round = 0; round < MAX_ROUNDS; round++) {
      let improved = false
      for (const i of free) {
        const v = vars[i]!
        let best = scoreAfter(0, 0)
        let bestDelta = 0
        for (let at = 0; at <= v.last; at++) {
          const score = scoreAfter(i, at - v.at)
          if (score < best - 1e-9) [best, bestDelta] = [score, at - v.at]
        }
        if (bestDelta !== 0) {
          move([[i, bestDelta]])
          improved = true
        }
      }
      if (improved) continue
      // A fit is good enough. Otherwise, one at a time can get stuck, so try trading
      // a little of one food for another.
      if (!isOutside()) break
      let best = scoreAfter(0, 0)
      let bestMoves: [number, number][] | null = null
      for (const i of free)
        for (const j of free) {
          if (j <= i) continue
          for (const di of [-2, -1, 1, 2])
            for (const dj of [-2, -1, 1, 2]) {
              const ti = vars[i]!.at + di
              const tj = vars[j]!.at + dj
              if (ti < 0 || ti > vars[i]!.last || tj < 0 || tj > vars[j]!.last) continue
              const score = scoreAfter(i, di, j, dj)
              if (score < best - 1e-9) [best, bestMoves] = [score, [[i, di], [j, dj]]]
            }
        }
      if (!bestMoves) break
      move(bestMoves)
    }
  }

  /*
   * Stepping downhill can stop just short of a fit. When it does, look through
   * the amounts in order, skipping any branch that can no longer reach the band.
   */
  const findFit = (): boolean => {
    const limits = MACRO_KEYS.map((key, k) => {
      const goal = goals.find((g) => g.index === k)
      const [low, high] = key === 'kcal' ? [MEAL_KCAL.min, MEAL_KCAL.max] : [-Infinity, Infinity]
      return { low: Math.max(low, goal?.low ?? low), high: Math.min(high, goal?.high ?? high) }
    })
    const order = [...free].sort((i, j) => vars[j]!.per[0]! * vars[j]!.last - vars[i]!.per[0]! * vars[i]!.last)
    // The most that the foods from position n onwards can still add.
    const room = order.map((_, n) =>
      MACRO_KEYS.map((_, k) => order.slice(n).reduce((sum, i) => sum + vars[i]!.per[k]! * vars[i]!.last, 0)),
    )
    const base = total.map((t, k) => free.reduce((sum, i) => sum - vars[i]!.per[k]! * vars[i]!.at, t))
    const chosen: number[] = []
    let looks = 0
    const search = (n: number, now: number[]): boolean => {
      if (++looks > MAX_LOOKS) return false
      const open = limits.every(
        ({ low, high }, k) => now[k]! <= high + 1e-9 && now[k]! + (room[n]?.[k] ?? 0) >= low - 1e-9,
      )
      if (!open) return false
      if (n === order.length) return true
      const v = vars[order[n]!]!
      for (let at = 0; at <= v.last; at++) {
        chosen[n] = at
        if (search(n + 1, now.map((x, k) => x + v.per[k]! * at))) return true
      }
      return false
    }
    if (!search(0, base)) return false
    move(order.map((i, n) => [i, chosen[n]! - vars[i]!.at]))
    return true
  }

  settle()
  if (isOutside() && findFit()) settle()

  const lines = parts.map((part, i) => ({
    ingredientId: part.ingredientId,
    grams: part.minGrams + vars[i]!.at * part.stepGrams,
    optional: part.optional,
  }))
  const macros = macrosOf(lines)
  return {
    lines,
    macros,
    matched: targets ? matches(macros, targets) : withinLimits(macros),
    score: scoreAfter(0, 0),
  }
}
