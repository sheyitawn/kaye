import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'
import { play, type Cue } from './sound'

export interface Celebration {
  /** Confetti across the screen. */
  confetti?: boolean
  /** A short toast at the top. */
  title?: string
  sub?: string
  icon?: string
  /** CSS colour for the toast icon tile. */
  color?: string
  /** A sound to play with it. */
  sound?: Cue
}

const EVENT = 'kaye:celebrate'

/** Fire a celebration from anywhere; <Celebrations/> in the shell shows it. */
export function celebrate(c: Celebration) {
  window.dispatchEvent(new CustomEvent<Celebration>(EVENT, { detail: c }))
}

const COLOURS = ['var(--primary)', 'var(--gold)', 'var(--blue)', 'var(--violet)', 'var(--pink)']

export function Confetti() {
  const [pieces] = useState(() =>
    Array.from({ length: 46 }, (_, i) => ({
      x: `${Math.random() * 100}%`,
      dx: `${(Math.random() - 0.5) * 160}px`,
      r: `${(Math.random() - 0.5) * 900}deg`,
      d: `${1.6 + Math.random() * 1.2}s`,
      delay: `${Math.random() * 0.35}s`,
      c: COLOURS[i % COLOURS.length],
    })),
  )
  return (
    <div className="confetti" aria-hidden>
      {pieces.map((p, i) => (
        <i key={i} style={{ ['--x' as string]: p.x, ['--dx' as string]: p.dx, ['--r' as string]: p.r, ['--d' as string]: p.d, ['--delay' as string]: p.delay, ['--c' as string]: p.c }} />
      ))}
    </div>
  )
}

export function Celebrations() {
  const [items, setItems] = useState<(Celebration & { id: number })[]>([])
  useEffect(() => {
    let n = 0
    const on = (e: Event) => {
      const id = ++n
      const { sound } = (e as CustomEvent<Celebration>).detail
      if (sound) play(sound)
      setItems((xs) => [...xs, { ...(e as CustomEvent<Celebration>).detail, id }])
      setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 3200)
    }
    window.addEventListener(EVENT, on)
    return () => window.removeEventListener(EVENT, on)
  }, [])
  const toast = [...items].reverse().find((x) => x.title)
  return (
    <>
      {items.filter((x) => x.confetti).map((x) => <Confetti key={x.id} />)}
      {toast && (
        <Toast key={toast.id} icon={toast.icon ?? 'star'} color={toast.color}>
          <div className="num">{toast.title}</div>
          {toast.sub && <div className="small muted">{toast.sub}</div>}
        </Toast>
      )}
    </>
  )
}

function Toast({ icon, color, children }: { icon: string; color?: string; children: ReactNode }) {
  return (
    <div className="celebrate" role="status">
      <span className="kind-badge" style={color ? { ['--k' as string]: color } : undefined}>
        <Icon name={icon} size={26} />
      </span>
      <div>{children}</div>
    </div>
  )
}

/** Fires a celebration once, when it first renders with one (end screens: confetti brings the finish chime). */
export function Cheer({ c }: { c: Celebration | null }) {
  const fired = useRef(false)
  useEffect(() => {
    if (c && !fired.current) {
      fired.current = true
      celebrate(c.confetti && !c.sound ? { ...c, sound: 'finish' } : c)
    }
  }, [c])
  return null
}
