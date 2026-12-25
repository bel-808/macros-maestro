import { useEffect, useRef, useState, type ReactNode } from 'react'
import { photoOf } from '../photos'
import { display } from '../engine/nutrition'
import type { Macros, Version } from '../engine/types'

export const AI_PHOTO = 'AI-generated image. Your dish may look different.'
export const ESTIMATE = 'Macros are estimates for one serving, calculated from the ingredients, not from a picture.'

/** The screen's heading. It takes focus so that screen readers announce the new screen. */
export function Title({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])
  return (
    <h1 ref={ref} tabIndex={-1} className={className}>
      {children}
    </h1>
  )
}

export function Foot({ children }: { children: ReactNode }) {
  return <div className="foot">{children}</div>
}

/** The photo of one exact meal, or a clean empty state until that photo exists. */
export function Photo({ meal, className = '' }: { meal: Pick<Version, 'recipeId' | 'picks'>; className?: string }) {
  const photo = photoOf(meal)
  return (
    <span className={`photo ${className} ${photo ? '' : 'none'}`}>
      {photo ? <img src={photo.url} alt={photo.alt} loading="lazy" decoding="async" /> : 'Photo to come'}
    </span>
  )
}

export function MacroRow({ macros }: { macros: Macros }) {
  const m = display(macros)
  return (
    <p className="macros">
      <span><b>{m.kcal}</b>kcal</span>
      <span><b>{m.protein} g</b>protein</span>
      <span><b>{m.carbs} g</b>carbs</span>
      <span><b>{m.fat} g</b>fat</span>
    </p>
  )
}

interface CountProps {
  value: number
  step: number
  min: number
  max: number
  label: string
  unit?: string
  onChange: (value: number) => void
}

/** Plus, minus, or type the number. An empty box keeps the old number. */
export function Count({ value, step, min, max, label, unit = '', onChange }: CountProps) {
  const [text, setText] = useState<string | null>(null)
  const set = (n: number) => onChange(Math.min(max, Math.max(min, n)))
  const commit = () => {
    const n = Number(text)
    if (text !== null && text.trim() !== '' && Number.isFinite(n) && n > 0) set(Math.round(n * 10) / 10)
    setText(null)
  }
  return (
    <span className="count" role="group" aria-label={label}>
      <button type="button" aria-label={`Less ${label}`} disabled={value <= min} onClick={() => set(value - step)}>−</button>
      <input
        aria-label={`${label}${unit ? ', in grams' : ''}`}
        type="number"
        inputMode="decimal"
        value={text ?? value}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <span className="unit">{unit}</span>
      <button type="button" aria-label={`More ${label}`} disabled={value >= max} onClick={() => set(value + step)}>+</button>
    </span>
  )
}
