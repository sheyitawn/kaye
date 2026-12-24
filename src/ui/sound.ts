/**
 * Kàyé's sounds. Physical ones (card flip and slide, taps, the chest) are short CC0 recordings
 * by Kenney in public/sounds; the musical ones (right, wrong, combos, goals, finishing) are
 * synthesised here with Web Audio, so they need no files. Each cue also has a vibration.
 */

import { buzz } from './haptics'

export type Cue =
  // recordings
  | 'flip'
  | 'slide'
  | 'select'
  | 'tap'
  | 'toggle'
  // synthesised
  | 'correct'
  | 'wrong'
  | 'finish'
  | 'goal'
  | 'quest'
  | 'streak'
  // the chest, in the order it opens: a knock per tap, turning silver or gold, straining, open, then each prize
  | 'knock'
  | 'upgrade'
  | 'strain'
  | 'chest'
  | 'prize'
  | 'xp'
  | 'close'

const SAMPLES = ['flip', 'slide', 'select', 'tap', 'toggle', 'open', 'knock', 'latch', 'creak', 'coins'] as const
type Sample = (typeof SAMPLES)[number]
const SAMPLE_GAIN: Record<Sample, number> = { flip: 0.9, slide: 0.8, select: 0.45, tap: 0.35, toggle: 0.45, open: 0.9, knock: 0.7, latch: 0.5, creak: 1.4, coins: 0.7 }

let ctx: AudioContext | null = null
let enabled = true
const buffers = new Map<Sample, AudioBuffer>()
let loading: Promise<void> | null = null
let noise: AudioBuffer | null = null
const lastPlayed = new Map<string, number>()

/** Follows the Sounds setting (on unless turned off). */
export function setSoundEnabled(on: boolean) {
  enabled = on
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  try {
    ctx ??= new AC()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

function loadSamples(ac: AudioContext): Promise<void> {
  loading ??= Promise.all(
    SAMPLES.map(async (name) => {
      try {
        const res = await fetch(`${import.meta.env.BASE_URL}sounds/${name}.ogg`)
        buffers.set(name, await ac.decodeAudioData(await res.arrayBuffer()))
      } catch {
        // A sound that won't load just stays silent.
      }
    }),
  ).then(() => undefined)
  return loading
}

// Browsers only let audio start after a tap or key press: wake it on the first one, and load the recordings.
if (typeof window !== 'undefined') {
  const unlock = () => {
    const ac = audio()
    if (!ac) return
    // A silent blip, which iOS needs before it will play anything later.
    const g = ac.createGain()
    g.gain.value = 0
    const o = ac.createOscillator()
    o.connect(g).connect(ac.destination)
    o.start()
    o.stop(ac.currentTime + 0.01)
    void loadSamples(ac)
    window.removeEventListener('pointerdown', unlock, true)
    window.removeEventListener('keydown', unlock, true)
  }
  window.addEventListener('pointerdown', unlock, true)
  window.addEventListener('keydown', unlock, true)

  // Taps throughout the app: choices click, buttons and tabs tap, switches toggle. An element can
  // name its own cue with data-sound, or data-sound="none" when the screen plays one itself.
  document.addEventListener('click', (e) => {
    const el = (e.target as Element | null)?.closest?.(
      '[data-sound], .option, .chip, .choice-grid button, .confidence button, .day-picker button, .segmented button, main a[href], main button, nav a[href], header a[href], .btn, .icon-btn',
    )
    if (!el || (el as HTMLButtonElement).disabled) return
    const named = el.getAttribute('data-sound')
    if (named) {
      if (named !== 'none') play(named as Cue)
    } else if (el.matches('.option, .chip, .choice-grid button, .confidence button, .day-picker button')) play('select')
    else if (el.matches('.segmented button')) play('toggle')
    else play('tap')
  })
}

/** Plays a recording `at` seconds from now, from `skip` seconds into it. */
function sample(ac: AudioContext, name: Sample, at = 0, rate = 1, skip = 0) {
  const buf = buffers.get(name)
  if (!buf) {
    void loadSamples(ac)
    return
  }
  const src = ac.createBufferSource()
  src.buffer = buf
  src.playbackRate.value = rate
  const g = ac.createGain()
  g.gain.value = SAMPLE_GAIN[name]
  src.connect(g).connect(ac.destination)
  src.start(ac.currentTime + at, skip)
}

/** One bell-like note: a sine with a quiet octave above, fast attack, soft decay. */
function bell(ac: AudioContext, out: AudioNode, freq: number, at: number, dur: number, vol: number, shape: OscillatorType = 'sine') {
  const g = ac.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.linearRampToValueAtTime(vol, at + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  g.connect(out)
  for (const [mult, level, type] of [
    [1, 1, shape],
    [2, 0.22, 'sine'],
    [3, 0.06, 'triangle'],
  ] as const) {
    const o = ac.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(freq * mult, at)
    const og = ac.createGain()
    og.gain.value = level
    o.connect(og).connect(g)
    o.start(at)
    o.stop(at + dur + 0.05)
  }
}

/** A breathy rising whoosh (filtered noise), for the streak flame. */
function whoosh(ac: AudioContext, out: AudioNode, at: number, dur: number, vol: number) {
  if (!noise) {
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const src = ac.createBufferSource()
  src.buffer = noise
  const f = ac.createBiquadFilter()
  f.type = 'bandpass'
  f.Q.value = 1.2
  f.frequency.setValueAtTime(350, at)
  f.frequency.exponentialRampToValueAtTime(2600, at + dur)
  const g = ac.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.linearRampToValueAtTime(vol, at + dur * 0.6)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  src.connect(f).connect(g).connect(out)
  src.start(at)
  src.stop(at + dur + 0.05)
}

/** A low drum hit that drops in pitch, for weight under the chest's knocks and burst. */
function thump(ac: AudioContext, out: AudioNode, at: number, from: number, vol: number) {
  const o = ac.createOscillator()
  const g = ac.createGain()
  o.frequency.setValueAtTime(from, at)
  o.frequency.exponentialRampToValueAtTime(from * 0.4, at + 0.18)
  g.gain.setValueAtTime(vol, at)
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.24)
  o.connect(g).connect(out)
  o.start(at)
  o.stop(at + 0.28)
}

const N = {
  C5: 523.25,
  E5: 659.25,
  G5: 783.99,
  A5: 880,
  B5: 987.77,
  C6: 1046.5,
  D6: 1174.66,
  E6: 1318.51,
  G6: 1567.98,
  A6: 1760,
  B6: 1975.53,
  C7: 2093,
}

/**
 * Holds a mix of plain waves until the returned function is called, for the wave mixer. It plays
 * even with sounds turned off: someone pressed "Hear it".
 */
export function hum(waves: { f: number; a: number }[]): () => void {
  const ac = audio()
  if (!ac) return () => {}
  const out = ac.createGain()
  const loud = 0.22 / Math.max(1, waves.reduce((s, w) => s + w.a, 0))
  out.gain.setValueAtTime(0, ac.currentTime)
  out.gain.linearRampToValueAtTime(loud, ac.currentTime + 0.03)
  out.connect(ac.destination)
  const all = waves.map(({ f, a }) => {
    const o = ac.createOscillator()
    const g = ac.createGain()
    o.frequency.value = f
    g.gain.value = a
    o.connect(g).connect(out)
    o.start()
    return o
  })
  return () => {
    out.gain.cancelScheduledValues(ac.currentTime)
    out.gain.setTargetAtTime(0, ac.currentTime, 0.02)
    all.forEach((o) => o.stop(ac.currentTime + 0.15))
  }
}

/** One heartbeat in a stethoscope: a low, soft knock. Follows the Sounds setting. */
export function heartbeat() {
  buzz('tap')
  const ac = enabled ? audio() : null
  if (!ac) return
  const t = ac.currentTime + 0.01, o = ac.createOscillator(), g = ac.createGain()
  o.frequency.setValueAtTime(95, t)
  o.frequency.exponentialRampToValueAtTime(48, t + 0.12)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.5, t + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16)
  o.connect(g).connect(ac.destination)
  o.start(t)
  o.stop(t + 0.18)
}

/** A ship's horn for `secs` seconds: a few low notes with a soft edge. Follows the Sounds setting. */
export function blast(secs: number) {
  buzz(secs > 1 ? 'knock' : 'tap')
  const ac = enabled ? audio() : null
  if (!ac) return
  const t = ac.currentTime + 0.01, out = ac.createGain(), soft = ac.createBiquadFilter()
  soft.type = 'lowpass'
  soft.frequency.value = 900
  out.gain.setValueAtTime(0, t)
  out.gain.linearRampToValueAtTime(0.16, t + 0.05)
  out.gain.setValueAtTime(0.16, t + secs - 0.08)
  out.gain.linearRampToValueAtTime(0, t + secs)
  soft.connect(out).connect(ac.destination)
  for (const f of [155, 185, 233]) {
    const o = ac.createOscillator()
    o.type = 'sawtooth'
    o.frequency.value = f
    o.connect(soft)
    o.start(t)
    o.stop(t + secs + 0.05)
  }
}

/**
 * Plays a cue. `level` lifts the right-answer chime for answers in a row (3, 4, 5…), pitches
 * the XP ticks as they count up, raises each knock on a chest (1, 2, 3), and makes silver (1)
 * and gold (2) chests sound bigger.
 */
export function play(cue: Cue, opts: { level?: number } = {}) {
  const now = performance.now()
  // The same cue twice within 40 ms (a click caught twice) plays once.
  if (now - (lastPlayed.get(cue) ?? 0) < 40) return
  lastPlayed.set(cue, now)
  buzz(cue, opts.level)
  if (!enabled) return
  const ac = audio()
  if (!ac) return
  switch (cue) {
    case 'flip':
    case 'slide':
    case 'select':
    case 'tap':
    case 'toggle':
      sample(ac, cue)
      return
  }
  const out = ac.createGain()
  out.gain.value = 0.5
  out.connect(ac.destination)
  const t = ac.currentTime + 0.02
  const level = opts.level ?? 0
  switch (cue) {
    case 'correct': {
      bell(ac, out, N.E5, t, 0.22, 0.5)
      bell(ac, out, N.B5, t + 0.07, 0.24, 0.5)
      bell(ac, out, N.E6, t + 0.14, 0.45, 0.45)
      // Answers in a row add a higher sparkle that climbs with the run.
      if (level >= 3) {
        const top = [N.G6, N.A6, N.B6, N.C7][Math.min(3, level - 3)]
        bell(ac, out, top, t + 0.21, 0.5, 0.3)
      }
      break
    }
    case 'wrong':
      bell(ac, out, 311.13, t, 0.18, 0.32, 'triangle')
      bell(ac, out, 233.08, t + 0.11, 0.32, 0.3, 'triangle')
      break
    case 'finish': {
      ;[N.C5, N.E5, N.G5, N.C6].forEach((f, i) => bell(ac, out, f, t + i * 0.1, 0.3, 0.45))
      const land = t + 0.42
      for (const f of [N.G5, N.C6, N.E6]) bell(ac, out, f, land, 1.1, 0.32)
      bell(ac, out, N.G6, land + 0.12, 0.6, 0.16)
      break
    }
    case 'goal':
      ;[N.G5, N.B5, N.D6, N.G6].forEach((f, i) => bell(ac, out, f, t + i * 0.075, 0.35, 0.42))
      for (const f of [N.D6, N.G6, N.B6]) bell(ac, out, f, t + 0.34, 0.9, 0.24)
      break
    case 'quest':
      bell(ac, out, N.A5, t, 0.3, 0.45)
      bell(ac, out, N.E6, t + 0.1, 0.6, 0.4)
      bell(ac, out, N.A6, t + 0.2, 0.4, 0.14)
      break
    case 'streak':
      whoosh(ac, out, t, 0.45, 0.55)
      bell(ac, out, N.C6, t + 0.32, 0.5, 0.36)
      bell(ac, out, N.G6, t + 0.4, 0.7, 0.3)
      break
    case 'knock':
      sample(ac, 'knock', 0, 0.85 + level * 0.12)
      thump(ac, out, t, 130 + level * 25, 0.8)
      bell(ac, out, [N.C5, N.E5, N.G5][Math.min(2, Math.max(0, level - 1))], t + 0.03, 0.35, 0.16)
      break
    case 'upgrade':
      whoosh(ac, out, t, 0.3, 0.4)
      ;(level >= 2 ? [N.E6, N.G6, N.B6, N.E6 * 2] : [N.C6, N.E6, N.G6]).forEach((f, i) => bell(ac, out, f, t + 0.1 + i * 0.05, 0.5, 0.26))
      break
    case 'strain':
      sample(ac, 'creak', 0, 1.1)
      whoosh(ac, out, t, 0.6, 0.6)
      for (let i = 0; i < 6; i++) thump(ac, out, t + i * 0.09, 90 + i * 14, 0.25 + i * 0.08)
      break
    case 'chest': {
      sample(ac, 'latch')
      sample(ac, 'open', 0.04, 1, 0.34)
      sample(ac, 'coins', 0.1)
      thump(ac, out, t, 170, 1)
      const run = [N.C6, N.E6, N.G6, N.C7]
      run.forEach((f, i) => bell(ac, out, f, t + 0.1 + i * 0.06, 0.5, 0.26))
      const land = t + 0.36
      for (const f of level >= 1 ? [N.G5, N.C6, N.E6, N.G6] : [N.C6, N.G6]) bell(ac, out, f, land, 1.2, 0.2)
      // Gold: a second, higher run on top.
      if (level >= 2) [N.E6, N.G6, N.C7, N.E6 * 2, N.G6 * 2].forEach((f, i) => bell(ac, out, f, land + 0.16 + i * 0.07, 0.6, 0.18))
      break
    }
    case 'prize':
      whoosh(ac, out, t, 0.25, 0.3)
      bell(ac, out, N.G5, t + 0.12, 0.4, 0.36)
      bell(ac, out, N.D6, t + 0.2, 0.5, 0.36)
      bell(ac, out, N.G6, t + 0.28, 0.9, 0.34)
      if (level >= 2) for (const f of [N.B6, N.D6 * 2]) bell(ac, out, f, t + 0.42, 1, 0.16)
      break
    case 'xp':
      bell(ac, out, 1200 + Math.min(level, 12) * 60, t, 0.06, 0.12)
      break
    case 'close':
      ;[N.C6, N.G5, N.E5, N.C5].forEach((f, i) => bell(ac, out, f, t + i * 0.16, 0.9, 0.26))
      break
  }
  setTimeout(() => out.disconnect(), 3000)
}
