import { WORDS_PER_MINUTE, wordCount, type Episode } from '../content/episodes'

/** When each line starts, in seconds: from the recording, or worked out from its length. */
export function lineStarts(ep: Episode): number[] {
  let t = 0
  return ep.transcript.map((l) => {
    const at = l.time ?? t
    t = at + (wordCount(l.text) / WORDS_PER_MINUTE) * 60
    return at
  })
}

export function episodeLength(ep: Episode): number {
  if (ep.seconds) return ep.seconds
  const starts = lineStarts(ep)
  const last = ep.transcript.length - 1
  return starts[last] + (wordCount(ep.transcript[last].text) / WORDS_PER_MINUTE) * 60
}

/** The line being said at `t` seconds. */
export function lineAt(starts: number[], t: number): number {
  let i = 0
  while (i + 1 < starts.length && starts[i + 1] <= t + 0.001) i++
  return i
}

export function chapterOf(ep: Episode, line: number): number {
  let i = 0
  while (i + 1 < ep.chapters.length && ep.chapters[i + 1].startLine <= line) i++
  return i
}

/**
 * Splits a line into pieces a phone's voice will finish: some browsers stop after about 15 seconds,
 * so nothing longer than `max` characters, cut at the end of a sentence or, failing that, at a comma or space.
 */
export function speechPieces(text: string, max = 180): string[] {
  const out: string[] = []
  for (const sentence of text.match(/[^.!?]+[.!?]+["”’)]*(?=\s|$)|\S[^]*$/g)?.map((s) => s.trim()) ?? [text]) {
    let rest = sentence
    while (rest.length > max) {
      const cut = Math.max(rest.lastIndexOf(', ', max), rest.lastIndexOf('; ', max))
      const at = cut > max / 3 ? cut + 1 : rest.lastIndexOf(' ', max)
      if (at <= 0) break
      out.push(rest.slice(0, at).trim())
      rest = rest.slice(at).trim()
    }
    if (rest) out.push(rest)
  }
  return out
}

/**
 * Episodes to fill `minutes`: ones not heard yet first, in course order, and never over the time,
 * except that a single episode is offered if nothing fits. Then the gap is filled with old favourites.
 */
export function fillQueue(episodes: Episode[], minutes: number, heard: ReadonlySet<string>): Episode[] {
  const queue: Episode[] = []
  let left = minutes
  for (const e of [...episodes.filter((x) => !heard.has(x.id)), ...episodes.filter((x) => heard.has(x.id))]) {
    if (e.minutes > left) continue
    queue.push(e)
    left -= e.minutes
  }
  if (queue.length) return queue
  const shortest = [...episodes].sort((a, b) => a.minutes - b.minutes)[0]
  return shortest ? [shortest] : []
}

export function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export interface VoiceInfo {
  name: string
  lang: string
  localService: boolean
}

/** Two English voices that sound different, ones that work offline first. */
export function pickVoices<T extends VoiceInfo>(voices: T[]): { HOST?: T; EXPERT?: T } {
  const order = ['en-ng', 'en-gb', 'en-us', 'en-au', 'en-in']
  const rank = (v: T) => {
    const lang = v.lang.toLowerCase().replace('_', '-')
    const i = order.findIndex((l) => lang.startsWith(l))
    return (v.localService ? 0 : 100) + (i < 0 ? order.length : i)
  }
  const en = voices.filter((v) => /^en/i.test(v.lang)).sort((a, b) => rank(a) - rank(b))
  const HOST = en[0]
  // Another accent tells two speakers apart better than another voice of the same one.
  const EXPERT = en.find((v) => v.localService === HOST?.localService && v.lang !== HOST?.lang) ?? en.find((v) => v.name !== HOST?.name) ?? HOST
  return { HOST, EXPERT }
}
