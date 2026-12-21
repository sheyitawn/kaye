import { useEffect, useState, useSyncExternalStore } from 'react'
import { dayKey } from '../engine/dates'

/**
 * The 50/10 Block timer. Kept in localStorage (it's screen state, not learning data) so it
 * survives reloads and shows in the top bar on every screen.
 */
export interface TimerState {
  date: string
  /** Blocks started today; the current one when running. */
  block: number
  phase: 'idle' | 'focus' | 'break'
  endsAt: number
  /** Seconds left when paused. */
  pausedLeft: number | null
  focusMinutes: number
  breakMinutes: number
}

const KEY = 'ka-block-timer'
const listeners = new Set<() => void>()

function fresh(): TimerState {
  return { date: dayKey(), block: 0, phase: 'idle', endsAt: 0, pausedLeft: null, focusMinutes: 50, breakMinutes: 10 }
}

let cache: TimerState = load()

function load(): TimerState {
  try {
    const raw = localStorage.getItem(KEY)
    const s = raw ? (JSON.parse(raw) as TimerState) : fresh()
    return s.date === dayKey() ? s : fresh()
  } catch {
    return fresh()
  }
}

function save(s: TimerState) {
  cache = s
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* private mode: keep it in memory */
  }
  listeners.forEach((l) => l())
}

/** Moves focus → break → idle as time runs out. */
function advance(now = Date.now()): TimerState {
  let s = cache.date === dayKey(now) ? cache : fresh()
  if (s.pausedLeft === null) {
    if (s.phase === 'focus' && now >= s.endsAt) {
      s = { ...s, phase: 'break', endsAt: s.endsAt + s.breakMinutes * 60_000 }
      notify('Block done. Take a 10-minute break: stand up, look far away.')
    }
    if (s.phase === 'break' && now >= s.endsAt) {
      s = { ...s, phase: 'idle', endsAt: 0 }
      notify('Break over. Start the next Block when ready.')
    }
  }
  if (s !== cache) save(s)
  return s
}

function notify(text: string) {
  try {
    navigator.vibrate?.(200)
    if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification('Kàyé', { body: text })
  } catch {
    /* ignore */
  }
}

export const timer = {
  start(focusMinutes: number, breakMinutes: number) {
    const s = advance()
    save({ ...s, block: s.block + 1, phase: 'focus', endsAt: Date.now() + focusMinutes * 60_000, pausedLeft: null, focusMinutes, breakMinutes })
    if ('Notification' in window && Notification.permission === 'default') void Notification.requestPermission().catch(() => {})
  },
  pause() {
    const s = advance()
    if (s.phase === 'idle' || s.pausedLeft !== null) return
    save({ ...s, pausedLeft: Math.max(0, Math.round((s.endsAt - Date.now()) / 1000)) })
  },
  resume() {
    const s = advance()
    if (s.pausedLeft === null) return
    save({ ...s, endsAt: Date.now() + s.pausedLeft * 1000, pausedLeft: null })
  },
  skip() {
    const s = advance()
    if (s.phase === 'focus') save({ ...s, phase: 'break', endsAt: Date.now() + s.breakMinutes * 60_000, pausedLeft: null })
    else if (s.phase === 'break') save({ ...s, phase: 'idle', endsAt: 0, pausedLeft: null })
  },
  stop() {
    const s = advance()
    save({ ...s, phase: 'idle', endsAt: 0, pausedLeft: null })
  },
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Timer state plus seconds left, re-rendering every second while it runs. */
export function useBlockTimer(): TimerState & { left: number } {
  const s = useSyncExternalStore(subscribe, () => cache)
  const [, tick] = useState(0)
  useEffect(() => {
    if (s.phase === 'idle' || s.pausedLeft !== null) return
    const t = window.setInterval(() => {
      advance()
      tick((n) => n + 1)
    }, 1000)
    return () => window.clearInterval(t)
  }, [s.phase, s.pausedLeft])
  const left = s.pausedLeft ?? Math.max(0, Math.round((s.endsAt - Date.now()) / 1000))
  return { ...s, left }
}

export function formatClock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
