import { platform } from './install'
import type { Cue } from './sound'

/*
 * Small vibrations to go with each sound cue, so the app can be felt as well as heard. Phones
 * only: Android browsers support this, iPhones don't. Android skips them in silent mode.
 */

/** Milliseconds on, off, on… Taps are barely there; wins build up. */
const PATTERNS: Record<Cue, number[] | null> = {
  tap: [10],
  select: [14],
  toggle: [16],
  flip: [10, 45, 16],
  slide: [12],
  correct: [16, 55, 28],
  wrong: [55, 60, 55],
  quest: [18, 60, 40],
  goal: [20, 50, 20, 50, 60],
  streak: [12, 30, 20, 30, 30, 30, 70],
  finish: [20, 70, 20, 70, 20, 70, 80],
  knock: [22],
  upgrade: [14, 30, 14, 30, 60],
  // Beats that get longer and closer together until it bursts (about 0.6 s).
  strain: [14, 60, 18, 52, 24, 44, 32, 36, 42, 28, 56, 20, 80],
  chest: [110, 50, 30, 40, 30, 40, 50],
  prize: [24, 50, 24, 50, 90],
  close: [30, 130, 40],
  // Counting up already ticks; buzzing it too would cut off the finish.
  xp: null,
}

let enabled = true

export function hapticsAvailable(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && platform() === 'android'
}

/** Follows the Haptics setting (on unless turned off). */
export function setHapticsEnabled(on: boolean) {
  enabled = on
}

/**
 * The vibration for a cue. Answers in a row (`level` 3 and up) end on a stronger beat, each
 * knock on a chest hits harder, and better chests burst for longer.
 */
export function patternFor(cue: Cue, level = 0): number[] | null {
  const p = PATTERNS[cue]
  if (cue === 'knock') return [14 + level * 10]
  if (cue === 'chest') return [...PATTERNS.chest!, ...Array.from({ length: level }, () => [40, 70]).flat()]
  if (!p || cue !== 'correct' || level < 3) return p
  return [...p, 45, Math.min(60, 30 + (level - 3) * 8)]
}

export function buzz(cue: Cue, level = 0) {
  if (!enabled || !hapticsAvailable()) return
  const p = patternFor(cue, level)
  if (p) navigator.vibrate(p)
}
