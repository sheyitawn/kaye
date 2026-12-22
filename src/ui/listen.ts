import { useSyncExternalStore } from 'react'
import { chapterOf, episodeLength, lineAt, lineStarts, pickVoices, speechPieces } from '../engine/listen'
import type { Episode } from '../content/episodes'
import { logListen } from '../db/listen'
import { audioHref, savedAudio } from './downloads'

/*
 * The Listen player. One for the whole app, so it keeps going while you move between pages.
 * An episode with a recording plays as audio. One without is read out by the device's own voices.
 */

export interface PlayerState {
  ep: Episode | null
  /** What plays after this one. */
  next: Episode[]
  /** Seconds into the episode. */
  at: number
  line: number
  playing: boolean
  /** question: the thing to think about first. talk: the episode. done: it has finished. */
  phase: 'question' | 'talk' | 'done'
  rate: number
  /** Minutes until it stops by itself, or the end of this episode. */
  sleep: number | 'end' | null
  /** The log entry of the episode just finished, for "what stuck?". */
  logged: string | null
  problem: string | null
}

export const RATES = [0.8, 1, 1.2, 1.5, 1.75, 2]
export const THINK_SECONDS = 5
const MEMORY = 'kaye-listen'

interface Memory {
  rate?: number
  at?: Record<string, number>
}
function memory(): Memory {
  try {
    return (JSON.parse(localStorage.getItem(MEMORY) ?? '{}') as Memory) ?? {}
  } catch {
    return {}
  }
}
function remember(change: (m: Memory) => void) {
  try {
    const m = memory()
    change(m)
    localStorage.setItem(MEMORY, JSON.stringify(m))
  } catch {
    // Private mode: it just won't remember.
  }
}

let state: PlayerState = { ep: null, next: [], at: 0, line: 0, playing: false, phase: 'talk', rate: 1, sleep: null, logged: null, problem: null }
const listeners = new Set<() => void>()
function set(change: Partial<PlayerState>) {
  state = { ...state, ...change }
  listeners.forEach((l) => l())
}
export function usePlayer(): PlayerState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}

let starts: number[] = []
let sleepTimer: ReturnType<typeof setTimeout> | undefined

export const recorded = (ep: Episode) => !!ep.audioUrl
export const canRead = typeof window !== 'undefined' && 'speechSynthesis' in window

// ---------- the device's voices ----------

/** Goes up whenever something new is said or speech stops, so late events from before are ignored. */
let turn = 0
let ticker: ReturnType<typeof setInterval> | undefined
/** Chrome forgets an utterance, and its events, if nothing refers to it. */
const holding = new Set<SpeechSynthesisUtterance>()
let lock: { release(): Promise<void> } | null = null

function hush() {
  turn++
  holding.clear()
  clearInterval(ticker)
  if (canRead) speechSynthesis.cancel()
}

function speak(text: string, who: 'HOST' | 'EXPERT', done: () => void) {
  const me = ++turn
  const voices = pickVoices(speechSynthesis.getVoices())
  const pieces = speechPieces(text)
  const voice = voices[who]
  const same = voices.HOST === voices.EXPERT
  let i = 0
  const step = () => {
    if (me !== turn) return
    if (i >= pieces.length) return done()
    const u = new SpeechSynthesisUtterance(pieces[i++])
    if (voice) u.voice = voice
    u.lang = voice?.lang ?? 'en-GB'
    u.rate = state.rate
    // Only one voice on this device: a lower pitch tells the two speakers apart.
    u.pitch = who === 'EXPERT' && same ? 0.8 : 1
    u.onend = step
    u.onerror = (e) => {
      if (me !== turn || e.error === 'interrupted' || e.error === 'canceled') return
      hush()
      set({ playing: false, problem: 'This device couldn’t read the episode aloud. The transcript is below.' })
    }
    holding.clear()
    holding.add(u)
    speechSynthesis.speak(u)
  }
  speechSynthesis.cancel()
  // Android drops speech that starts in the same moment as a cancel.
  setTimeout(step, 60)
}

function readFrom(line: number) {
  const ep = state.ep
  if (!ep) return
  set({ line, at: starts[line] })
  remember((m) => ((m.at ??= {})[ep.id] = starts[line]))
  const end = starts[line + 1] ?? episodeLength(ep)
  clearInterval(ticker)
  ticker = setInterval(() => state.at < end - 1 && set({ at: Math.min(end - 1, state.at + state.rate) }), 1000)
  speak(ep.transcript[line].text, ep.transcript[line].speaker, () => (line + 1 < ep.transcript.length ? readFrom(line + 1) : finish()))
}

/** The voices stop when the screen locks, so keep it on while they talk. */
async function keepAwake(on: boolean) {
  try {
    if (on && !lock) lock = await (navigator as unknown as { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen') ?? null
    else if (!on && lock) {
      await lock.release()
      lock = null
    }
  } catch {
    lock = null
  }
}

// ---------- a recording ----------

let audio: HTMLAudioElement | null = null
let objectUrl: string | null = null

function audioFor(ep: Episode): HTMLAudioElement {
  if (!audio) {
    audio = new Audio()
    audio.preload = 'metadata'
    audio.addEventListener('timeupdate', () => {
      if (!state.ep || !recorded(state.ep) || state.phase !== 'talk') return
      const at = audio!.currentTime
      set({ at, line: lineAt(starts, at) })
      remember((m) => ((m.at ??= {})[state.ep!.id] = at))
    })
    // The lock screen and headphones can stop and start it too.
    audio.addEventListener('play', () => set({ playing: true }))
    audio.addEventListener('pause', () => set({ playing: false }))
    audio.addEventListener('ended', () => finish())
    audio.addEventListener('error', () => state.ep && recorded(state.ep) && set({ playing: false, problem: 'The recording didn’t load. Check the connection, or download it while you’re online.' }))
  }
  if (audio.dataset.id !== ep.id) {
    audio.dataset.id = ep.id
    if (objectUrl) URL.revokeObjectURL(objectUrl)
    objectUrl = null
  }
  return audio
}

async function playFile(ep: Episode, at: number) {
  const a = audioFor(ep)
  if (!a.src || a.dataset.loaded !== ep.id) {
    const blob = await savedAudio(ep)
    if (blob) objectUrl = URL.createObjectURL(blob)
    a.src = objectUrl ?? audioHref(ep)
    a.dataset.loaded = ep.id
  }
  a.playbackRate = state.rate
  a.currentTime = at
  await a.play().catch((e: Error) => e.name !== 'AbortError' && set({ playing: false }))
}

// ---------- controls ----------

export function start(ep: Episode, next: Episode[] = []) {
  stopSound()
  starts = lineStarts(ep)
  const m = memory()
  const at = m.at?.[ep.id] ?? 0
  const resume = at > 5 && at < episodeLength(ep) - 20
  set({ ep, next, at: resume ? at : 0, line: resume ? lineAt(starts, at) : 0, rate: m.rate ?? state.rate, phase: resume ? 'talk' : 'question', playing: true, logged: null, problem: null })
  media(ep)
  if (resume) play()
  else ask()
}

/** Says the question to think about, then waits before the episode starts. */
function ask() {
  const ep = state.ep!
  if (recorded(ep) || !canRead) {
    thinking = setTimeout(play, THINK_SECONDS * 1000)
    return
  }
  void keepAwake(true)
  speak(`Before we start, a question to think about. ${ep.preQuestion}`, 'HOST', () => (thinking = setTimeout(play, THINK_SECONDS * 1000)))
}
let thinking: ReturnType<typeof setTimeout> | undefined

export function play() {
  const { ep, at, phase } = state
  if (!ep) return
  clearTimeout(thinking)
  const from = phase === 'done' ? 0 : at
  set({ phase: 'talk', playing: true, problem: null })
  if (recorded(ep)) void playFile(ep, from)
  else if (canRead) {
    void keepAwake(true)
    readFrom(lineAt(starts, from))
  } else set({ playing: false, problem: 'This browser has no voices to read with. The transcript is below.' })
}

export function pause() {
  stopSound()
  set({ playing: false })
}

function stopSound() {
  clearTimeout(thinking)
  hush()
  audio?.pause()
  void keepAwake(false)
}

export function toggle() {
  if (state.playing) pause()
  else play()
}

export function seek(to: number) {
  const { ep, playing } = state
  if (!ep) return
  const at = Math.max(0, Math.min(episodeLength(ep) - 1, to))
  clearTimeout(thinking)
  const line = lineAt(starts, at)
  set({ at, line, phase: 'talk' })
  if (recorded(ep)) {
    if (playing) void playFile(ep, at)
    else if (audio) audio.currentTime = at
  } else if (playing) readFrom(line)
}
/** With voices, a jump lands on the start of a line, and always moves at least one. */
export function skip(by: number) {
  const to = state.at + by
  const line = lineAt(starts, Math.max(0, to))
  if (state.ep && !recorded(state.ep) && by > 0 && line === state.line) return seekLine(state.line + 1)
  seek(to)
}
export function seekLine(line: number) {
  if (line < starts.length) seek(starts[Math.max(0, line)])
}

export function setRate(rate: number) {
  set({ rate })
  remember((m) => (m.rate = rate))
  if (audio) audio.playbackRate = rate
  if (state.playing && state.phase === 'talk' && state.ep && !recorded(state.ep)) readFrom(state.line)
}

export function setSleep(sleep: PlayerState['sleep']) {
  clearTimeout(sleepTimer)
  set({ sleep })
  if (typeof sleep === 'number')
    sleepTimer = setTimeout(() => {
      pause()
      set({ sleep: null })
    }, sleep * 60_000)
}

export function close() {
  stopSound()
  clearTimeout(sleepTimer)
  set({ ep: null, next: [], playing: false, sleep: null, logged: null, problem: null })
}

/** The end of an episode: note it, then the next one, unless you asked it to stop here. */
async function finish() {
  const { ep, next, sleep } = state
  if (!ep) return
  stopSound()
  remember((m) => delete m.at?.[ep.id])
  set({ playing: false, phase: 'done', at: episodeLength(ep) })
  const logged = await logListen(ep, ep.minutes)
  if (state.ep !== ep) return
  if (next.length && sleep !== 'end') return start(next[0], next.slice(1))
  set({ logged, sleep: sleep === 'end' ? null : sleep })
}
export const markListened = () => finish()

function media(ep: Episode) {
  if (!('mediaSession' in navigator)) return
  const ms = navigator.mediaSession
  ms.metadata = new MediaMetadata({ title: ep.title, artist: 'Kàyé', album: ep.chapters[chapterOf(ep, state.line)].title, artwork: [{ src: `${import.meta.env.BASE_URL}pwa-512.png`, sizes: '512x512', type: 'image/png' }] })
  const on = (a: MediaSessionAction, f: (() => void) | null) => {
    try {
      ms.setActionHandler(a, f)
    } catch {
      // Older browsers don't know every button.
    }
  }
  on('play', play)
  on('pause', pause)
  on('seekbackward', () => skip(-15))
  on('seekforward', () => skip(30))
  on('previoustrack', () => skip(-15))
  on('nexttrack', state.next.length ? () => start(state.next[0], state.next.slice(1)) : null)
}

// Coming back to the app after the phone cut the voices off: pick up the line it was on.
if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !state.playing || !state.ep || recorded(state.ep)) return
    lock = null
    void keepAwake(true)
    if (state.phase === 'talk' && !speechSynthesis.speaking) readFrom(state.line)
  })

// Voices arrive late in Chrome; asking early means they're there by the first tap.
if (canRead) speechSynthesis.getVoices()
