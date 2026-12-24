// Records a podcast episode with two Kokoro voices, on this computer.
//   node authoring/record.mjs <voice folder> <module id> <episode id> speak [part/of]   say each line (parts can run side by side)
//   node authoring/record.mjs <voice folder> <module id> <episode id> join              one WAV, plus the start time of every line
//   node authoring/record.mjs <voice folder> <module id> <episode id> sounds            how the voices will pronounce it
//   node authoring/record.mjs <voice folder> <module id> <episode id> cut               one WAV per line, for hear.ps1
//   node authoring/record.mjs <voice folder> <module id> <episode id> compare           what hear.ps1 heard, against the script
//   node authoring/record.mjs <voice folder> <module id> <episode id> redo              drops rushed lines, so speak says them again
// <voice folder> holds node_modules with kokoro-js. Lines are kept there, so a changed line is the only one said again.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { constants, setPriority } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [folder, moduleId, episodeId, job, part = '1/1'] = process.argv.slice(2)
const root = resolve(folder)
const load = (p) => import(pathToFileURL(join(root, 'node_modules', p)).href)

// Puck was the male voice Windows' speech recognition understood best (84% of words; Michael 56%, George 58%).
const VOICES = { HOST: 'am_puck', EXPERT: 'af_heart' }
/** At 1 they say about 200 words a minute, too fast to learn from on a walk. */
const SPEED = 0.85
const RATE = 24000
/** Written one way, said another. */
const SAY = [[/\bnaira\b/g, 'nyra'], [/\bAda\b/g, 'Ahda'], [/\bIkorodu\b/g, 'Eekoh-rohdoo'], [/\bFalomo\b/g, 'Fahlomo'], [/\bObalende\b/g, 'Ohbah-lenday'], [/\bIkeja\b/g, 'Ee-kedja'], [/\bharmattan\b/gi, 'harmah-tann'], [/\bwaakye\b/gi, 'wah-chay'], [/\bewa agoyin\b/gi, 'ehwah ahgo-yeen'], [/\bakara\b/gi, 'ah-kah-rah'], [/\bkwashiorkor\b/gi, 'kwoshi-orkor'], [/\befo riro\b/gi, 'effaw reeraw'], [/\bEijkman\b/g, 'Ikemahn'], [/\bvitamin A (?=[a-z])/g, 'vitamin eigh ']]

const file = `content/episodes/${moduleId}.json`
const all = JSON.parse(readFileSync(file, 'utf8'))
const episode = all.find((e) => e.id === episodeId)
if (!episode) throw new Error(`No episode ${episodeId} in ${file}`)
const takes = join(root, 'takes')
mkdirSync(takes, { recursive: true })

const spoken = (text) => SAY.reduce((t, [from, to]) => t.replace(from, to), text).replace(/’/g, "'")
/** Groups of whole sentences: long enough to flow, short enough for the model. */
const pieces = (text) => {
  const out = []
  for (const s of spoken(text).split(/(?<=[.?!])\s+/)) {
    if (out.length && (out.at(-1) + s).length < 260) out[out.length - 1] += ' ' + s
    else out.push(s)
  }
  return out
}
const take = (line) => join(takes, createHash('sha1').update(VOICES[line.speaker] + SPEED + '|' + pieces(line.text).join('|')).digest('hex').slice(0, 16) + '.f32')

/** Cuts the silence at both ends, leaving a breath. */
const trim = (a) => {
  const loud = (v) => Math.abs(v) > 0.01
  const first = a.findIndex(loud)
  if (first < 0) return a
  return a.slice(Math.max(0, first - RATE * 0.03), Math.min(a.length, a.findLastIndex(loud) + RATE * 0.08))
}
const joinUp = (parts) => {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) { out.set(p, at); at += p.length }
  return out
}
const wav = (a) => {
  const b = Buffer.alloc(44 + a.length * 2)
  b.write('RIFF', 0); b.writeUInt32LE(36 + a.length * 2, 4); b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22)
  b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34)
  b.write('data', 36); b.writeUInt32LE(a.length * 2, 40)
  a.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2))
  return b
}
const read = (l) => { const b = readFileSync(take(l)); return new Float32Array(b.buffer, b.byteOffset, b.length / 4) }
const TOO_FAST = 200
const words = (t) => t.toLowerCase().replace(/’/g, "'").match(/[a-z']+/g) ?? []
/** Words a minute. One or two words say nothing about pace. */
const pace = (l, a) => { const n = words(l.text).length; return n < 3 ? 0 : n / (a.length / RATE / 60) }
const silence = (s) => new Float32Array(Math.round(s * RATE))

if (job === 'redo') {
  const fast = episode.transcript.filter((l) => existsSync(take(l)) && pace(l, read(l)) > TOO_FAST)
  for (const l of fast) rmSync(take(l))
  console.log(`${fast.length} rushed lines to say again`)
}

if (job === 'sounds') {
  const { phonemize } = await load('phonemizer/dist/phonemizer.js')
  for (const [i, l] of episode.transcript.entries()) console.log(i, l.speaker, (await phonemize(spoken(l.text), 'en-us')).join(' | '))
}

if (job === 'speak') {
  setPriority(constants.priority.PRIORITY_BELOW_NORMAL) // leaves the computer usable meanwhile
  const { KokoroTTS } = await load('kokoro-js/dist/kokoro.js')
  const { StyleTextToSpeech2Model, AutoTokenizer } = await load('@huggingface/transformers/dist/transformers.node.mjs')
  const id = 'onnx-community/Kokoro-82M-v1.0-ONNX'
  const model = await StyleTextToSpeech2Model.from_pretrained(id, { dtype: 'q8', device: 'cpu', session_options: { intraOpNumThreads: 2 } })
  const tts = new KokoroTTS(model, await AutoTokenizer.from_pretrained(id))
  const [n, of] = part.split('/').map(Number)
  // Longest first, dealt out like cards, so every part takes about as long.
  const byLength = [...episode.transcript].sort((a, b) => b.text.length - a.text.length)
  const todo = byLength.filter((l, i) => i % of === n - 1 && !existsSync(take(l)))
  const t = Date.now()
  let seconds = 0
  for (const l of todo) {
    const say = async (speed) => {
      const said = []
      for (const p of pieces(l.text)) {
        if (said.length) said.push(silence(0.22))
        said.push(trim((await tts.generate(p, { voice: VOICES[l.speaker], speed })).audio))
      }
      return joinUp(said)
    }
    let a = await say(SPEED)
    // Short lines come out rushed, so those are said again more slowly.
    if (pace(l, a) > TOO_FAST) a = await say(Math.max(0.62, (SPEED * 175) / pace(l, a)))
    seconds += a.length / RATE
    writeFileSync(take(l), Buffer.from(a.buffer))
  }
  console.log(`part ${part}: ${todo.length} lines, ${seconds.toFixed(0)} s of speech in ${((Date.now() - t) / 1000).toFixed(0)} s`)
}

const cuts = join(root, 'cuts')
if (job === 'cut') {
  mkdirSync(cuts, { recursive: true })
  episode.transcript.forEach((l, i) => { if (existsSync(take(l))) writeFileSync(join(cuts, `${i}.wav`), wav(joinUp([silence(0.3), read(l), silence(0.5)]))) })
}

if (job === 'compare') {
  const heard = Object.fromEntries(readdirSync(cuts).filter((f) => f.startsWith('heard-')).flatMap((f) => readFileSync(join(cuts, f), 'utf8').split(/\r?\n/).filter(Boolean).map((x) => x.split('\t'))))
  let hit = 0, all = 0
  for (const [i, l] of episode.transcript.entries()) {
    if (heard[i] === undefined) continue
    const got = words(heard[i]), want = words(l.text)
    const n = want.filter((w) => { const at = got.indexOf(w); if (at >= 0) got.splice(at, 1); return at >= 0 }).length
    const rate = pace(l, read(l))
    hit += n; all += want.length
    if (n / want.length < 0.6 || (rate && (rate < 110 || rate > 225))) console.log(i, l.speaker, `${n}/${want.length} words, ${rate.toFixed(0)} a minute\n   script: ${l.text}\n   heard:  ${heard[i]}`)
  }
  console.log(`${hit} of ${all} words heard (${((hit / all) * 100).toFixed(0)}%) in ${Object.keys(heard).length} lines`)
}

if (job === 'join') {
  const missing = episode.transcript.filter((l) => !existsSync(take(l))).length
  if (missing) throw new Error(`${missing} lines still to record`)
  const lines = episode.transcript.map(read)
  // Both voices at the same loudness, measured over the parts where someone is speaking.
  const level = (who) => {
    let sum = 0, n = 0
    lines.forEach((a, i) => { if (episode.transcript[i].speaker === who) for (const v of a) if (Math.abs(v) > 0.02) { sum += v * v; n++ } })
    return Math.sqrt(sum / n)
  }
  const gain = { HOST: 0.13 / level('HOST'), EXPERT: 0.13 / level('EXPERT') }
  const chapterStarts = new Set(episode.chapters.map((c) => c.startLine))
  const out = [silence(0.4)]
  let at = out[0].length
  episode.transcript.forEach((l, i) => {
    if (i) { const gap = silence(chapterStarts.has(i) ? 1.1 : l.text.length < 25 ? 0.25 : 0.4); out.push(gap); at += gap.length }
    l.time = Math.round((at / RATE) * 100) / 100
    out.push(lines[i].map((v) => Math.tanh(v * gain[l.speaker])))
    at += lines[i].length
  })
  out.push(silence(0.8))
  const a = joinUp(out)
  const to = join(root, `${episodeId}.wav`)
  writeFileSync(to, wav(a))
  episode.minutes = Math.max(1, Math.round(a.length / RATE / 60))
  episode.audioUrl = `audio/${episodeId}.mp3`
  episode.seconds = Math.round((a.length / RATE) * 10) / 10
  writeFileSync(file, JSON.stringify(all, null, 2) + '\n')
  console.log(to, (a.length / RATE).toFixed(1) + ' s', 'gain', gain)
}
