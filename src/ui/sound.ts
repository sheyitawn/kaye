/**
 * Kàyé's own short chimes, synthesised with Web Audio: no sound files to download or cache.
 * 'correct' is a quick rising bell; 'finish' is a brighter arpeggio for a finished lesson.
 */

export type Cue = 'correct' | 'finish'

let ctx: AudioContext | null = null
let enabled = true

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

// Browsers only let audio start after a tap or key press, so wake the audio on the first one.
// Answers are checked after a short save, a moment after the tap itself.
if (typeof window !== 'undefined') {
  const unlock = () => {
    if (!enabled) return
    const ac = audio()
    if (!ac) return
    // A silent blip, which iOS needs before it will play anything later.
    const g = ac.createGain()
    g.gain.value = 0
    const o = ac.createOscillator()
    o.connect(g).connect(ac.destination)
    o.start()
    o.stop(ac.currentTime + 0.01)
    window.removeEventListener('pointerdown', unlock)
    window.removeEventListener('keydown', unlock)
  }
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('keydown', unlock)
}

/** One bell-like note: a sine with a quiet octave above, fast attack, soft decay. */
function bell(ac: AudioContext, out: AudioNode, freq: number, at: number, dur: number, vol: number) {
  const g = ac.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.linearRampToValueAtTime(vol, at + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  g.connect(out)
  for (const [mult, level, type] of [
    [1, 1, 'sine'],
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

const NOTE = { C5: 523.25, E5: 659.25, G5: 783.99, B5: 987.77, C6: 1046.5, E6: 1318.51, G6: 1567.98 }

export function play(cue: Cue) {
  if (!enabled) return
  const ac = audio()
  if (!ac) return
  const out = ac.createGain()
  out.gain.value = 0.32
  out.connect(ac.destination)
  const t = ac.currentTime + 0.02
  if (cue === 'correct') {
    bell(ac, out, NOTE.E5, t, 0.22, 0.5)
    bell(ac, out, NOTE.B5, t + 0.07, 0.24, 0.5)
    bell(ac, out, NOTE.E6, t + 0.14, 0.45, 0.45)
  } else {
    const run = [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6]
    run.forEach((f, i) => bell(ac, out, f, t + i * 0.1, 0.3, 0.45))
    // A held chord to land on, with a little sparkle on top.
    const land = t + 0.42
    for (const f of [NOTE.G5, NOTE.C6, NOTE.E6]) bell(ac, out, f, land, 1.1, 0.32)
    bell(ac, out, NOTE.G6, land + 0.12, 0.6, 0.16)
  }
  setTimeout(() => out.disconnect(), 2500)
}
