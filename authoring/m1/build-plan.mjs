// Builds ledger.md and figures.md from outline.mjs and the extracted contents in authoring/raw/m1 (local only).
// Fails if a book section has no lesson and no reason, or if a lesson points at a section that does not exist.
// Usage: node authoring/m1/build-plan.mjs
import fs from 'node:fs'
import { books, units } from './outline.mjs'
import { essential } from './figure-plan.mjs'

const raw = 'authoring/raw/m1/'
const files = {
  AM: 'astrom-murray-feedback-systems', LA: 'labbe-kalman-filters', BF: 'barfoot-state-estimation', TH: 'thrun-probabilistic-robotics',
  LP: 'lynch-park-modern-robotics', GE: 'geron-hands-on-ml', BI: 'bishop-deep-learning', WI: 'wilson-naval-architecture-stability',
  IN: 'insaurralde-marine-autonomy', FD: 'ferreira-dias-robotic-perception',
}
const read = (f) => fs.readFileSync(raw + f, 'utf8')
const errors = []

// ---- 1. Every section of every book: {ch, sec, title, page}
const outline = (k) => read(files[k] + '.outline.tsv').split('\n').map((l) => { const [d, p, , t] = l.split('\t'); return { d: +d, p: +p, t: t ?? '' } })
const FRONT = /^(cover|contents|preface|acknowledg|synopsis|acronyms|notation|foreword|list of|bibliography|references|index|glossary|about the author|part |i+\. |feedback systems|©|to 1)/i

function numbered(k, chDepth, start = 1) {
  const out = []; let ch = start - 1, sec = 0, open = false
  for (const e of outline(k)) {
    if (e.d === chDepth) {
      const m = e.t.match(/^(\d+|[A-F])[ .]/) ?? e.t.match(/^Appendix ([A-F])/) ?? e.t.match(/^to 1\.25Appendix (A)/)
      open = !!m || (!FRONT.test(e.t))
      if (!open) continue
      ch = m ? m[1] : +ch + 1; sec = 0
      out.push({ ch: String(ch), sec: 0, title: e.t.replace(/^to 1\.25Appendix A/, '').replace(/^(\d+|[A-F])[ .]+/, ''), page: e.p })
    } else if (e.d === chDepth + 1 && open) {
      sec++; const m = e.t.match(/^(?:\d+|[A-F])\.(\d+) /)
      const n = m ? +m[1] : sec
      out.push({ ch: String(ch), sec: n, title: e.t.replace(/^(\d+|[A-F])(\.\d+)?\s+/, ''), page: e.p })
    }
  }
  return out
}
function fromToc(k, p0, p1, offset, re = /^\s*(\d+|[A-D])(?:\.(\d+))?\s+(\S.*?)\s{2,}(\d+)\s*$/) {
  const out = []; const pages = read(files[k] + '.txt').split('\f').slice(p0 - 1, p1)
  for (const line of pages.join('\n').split(/\r?\n/)) {
    const m = line.replace(/( ?\.){3,}/g, '  ').replace(/^\s*Appendix\s+/, '').match(re)
    if (m && !out.some((s) => s.ch === m[1] && s.sec === +(m[2] ?? 0))) out.push({ ch: m[1], sec: +(m[2] ?? 0), title: m[3].trim(), page: +m[4] + (typeof offset === 'function' ? offset(+m[4]) : offset) })
  }
  return out
}
// Labbe's outline has no numbers: the preface is chapter 1, and the two appendices come last.
function labbe() {
  const out = []; let ch = 0, sec = 0
  for (const e of outline('LA')) {
    if (e.d === 0) { const a = e.t.match(/^Appendix( I)? ?:/); ch = a ? (a[1] ? 'B' : 'A') : ch + 1; sec = 0; out.push({ ch: String(ch), sec: 0, title: e.t, page: e.p }) }
    else if (e.d === 1) out.push({ ch: String(ch), sec: ++sec, title: e.t, page: e.p })
  }
  return out
}
const LP = `1|Preview|1;2|Configuration Space|10|Degrees of Freedom of a Rigid Body 11,Degrees of Freedom of a Robot 14,Topology and Representation 20,Configuration and Velocity Constraints 25,Task Space and Workspace 28,Summary 32,Notes and References 33,Exercises 33;3|Rigid-Body Motions|50|Rigid-Body Motions in the Plane 53,Rotations and Angular Velocities 58,Rigid-Body Motions and Twists 75,Wrenches 92,Summary 94,Software 96,Notes and References 97,Exercises 98;4|Forward Kinematics|116;5|Velocity Kinematics and Statics|146;6|Inverse Kinematics|187;7|Kinematics of Closed Chains|209;8|Dynamics of Open Chains|231;9|Trajectory Generation|278;10|Motion Planning|302;11|Robot Control|345;12|Grasping and Manipulation|396;13|Wheeled Mobile Robots|441|Types of Wheeled Mobile Robots 441,Omnidirectional Wheeled Mobile Robots 443,Nonholonomic Wheeled Mobile Robots 448,Odometry 469,Mobile Manipulation 471,Summary 474,Notes and References 476,Exercises 477;A|Summary of Useful Formulas|486;B|Other Representations of Rotations|493;C|Denavit-Hartenberg Parameters|502;D|Optimization and Lagrange Multipliers|512`
const lp = LP.split(';').flatMap((c) => { const [ch, title, p, secs] = c.split('|'); return [{ ch, sec: 0, title, page: +p + 17 }, ...(secs ? secs.split(',').map((s, i) => { const m = s.match(/^(.*) (\d+)$/); return { ch, sec: i + 1, title: m[1], page: +m[2] + 17 } }) : [])] })
const TH = fromToc('TH', 3, 11, 12, /^\s*(\d+)(?:\.(\d+))?\s+([A-Z].*?)\s{2,}(\d+)\s*$/)
// Chapter titles that wrap over two lines in the contents.
for (const [ch, title, p] of [['10', 'Simultaneous Localization and Mapping', 245], ['11', 'The Extended Information Form Algorithm', 267], ['12', 'The Sparse Extended Information Filter', 303], ['13', 'Mapping with Unknown Data Association', 353], ['16', 'Partially Observable Markov Decision Processes', 437]])
  if (!TH.some((s) => s.ch === ch && s.sec === 0)) TH.push({ ch, sec: 0, title, page: p + 12 })
// The Bishop PDF leaves out blank pages between chapters, so the gap to the printed page number shrinks through the book.
const BI_GAPS = [[1, 20], [64, 19], [171, 18], [209, 17], [287, 16], [429, 15], [495, 14], [533, 13], [547, 12], [563, 11], [581, 10], [609, 9], [617, 8], [621, 7]]
function biOffset(p) { return BI_GAPS.findLast(([from]) => from <= p)[1] }
const sections = { AM: numbered('AM', 0), LA: labbe(), BF: numbered('BF', 1), TH, LP: lp, GE: numbered('GE', 0), BI: fromToc('BI', 11, 20, biOffset), WI: numbered('WI', 0), IN: numbered('IN', 0), FD: numbered('FD', 0) }
// Books with parts put chapters one level down; the loose chapters sit at the top.
for (const k of ['BF', 'GE', 'FD']) sections[k] = withParts(k)
function withParts(k) {
  const out = []; let ch = 0, sec = 0, base = 0, open = false
  for (const e of outline(k)) {
    const isPart = e.d === 0 && /^(Part |I+\. )/.test(e.t)
    if (isPart) { base = 1; open = false; continue }
    if (e.d === 0 && base === 1 && (/^\d+\. |^[A-F]\. |^\d+ |Appendi/.test(e.t))) base = 0
    if (e.d === base || (e.d === 0 && !isPart)) {
      if (e.d === 0) base = 0
      const m = e.t.match(/^(\d+|[A-F])[. ]/) ?? (/Appendix/.test(e.t) ? [0, 'A'] : null)
      open = !FRONT.test(e.t) || /Appendix/.test(e.t); if (/^Appendices$/.test(e.t)) { base = 1; open = false; continue }
      if (!open) continue
      ch = m ? m[1] : typeof ch === 'number' || /^\d+$/.test(ch) ? +ch + 1 : ch; sec = 0
      out.push({ ch: String(ch), sec: 0, title: e.t.replace(/^to 1\.25Appendix A/, '').replace(/^(\d+|[A-F])[. ]+/, ''), page: e.p })
    } else if (e.d === base + 1 && open) {
      sec++; const m = e.t.match(/^(?:\d+|[A-F])\.(\d+) /)
      out.push({ ch: String(ch), sec: m ? +m[1] : sec, title: e.t.replace(/^(\d+|[A-F])\.\d+\s+/, ''), page: e.p })
    }
  }
  return out
}
// Bookmarks that point one page out in the PDFs themselves, checked by eye.
for (const [k, ch, sec, page] of [['WI', '14', 2, 184], ['WI', '14', 3, 196], ['IN', '5', 3, 117]]) sections[k].find((s) => s.ch === ch && s.sec === sec).page = page
for (const k in sections) { const s = sections[k]; s.sort((a, b) => a.page - b.page || a.sec - b.sec); s.forEach((x, i) => { x.k = k; x.end = Math.max(x.page, (s.slice(i + 1).find((y) => y.page > x.page)?.page ?? x.page + 1) - 1); x.lessons = [] }) }

// ---- 2. Lessons
const lessons = []
units.forEach((u, ui) => u.lessons.trim().split('\n').forEach((line, li) => {
  const [title, minutes, level, objective, covers] = line.split('|').map((s) => s.trim())
  const id = `m1-u${ui + 1}-l${li + 1}`; const l = { id, unit: ui, title, minutes: +minutes, level, objective, covers, gaps: [], refs: [] }
  if (!covers || !'RUAC'.includes(level)) errors.push(`${id}: bad line`)
  if (l.minutes < 8 || l.minutes > 15) errors.push(`${id}: ${minutes} minutes is outside 8-15`)
  for (const part of covers.split(';').map((s) => s.trim())) {
    const [k, ...refs] = part.split(/\s+/)
    if (/^G\d+$/.test(k)) { l.gaps.push(k, ...refs); continue }
    if (!books[k]) { errors.push(`${id}: unknown book ${k}`); continue }
    for (const r of refs) {
      const mark = /[~^]$/.test(r) ? r.at(-1) : ''; const [ch, sec] = r.replace(/[~^]$/, '').split('.')
      const hit = sections[k].filter((s) => s.ch === ch && (sec === undefined || s.sec === +sec))
      if (!hit.length) { errors.push(`${id}: ${k} ${r} does not exist`); continue }
      l.refs.push(`${k} ${r}`); hit.forEach((s) => s.lessons.push({ id, mark }))
    }
  }
  lessons.push(l)
}))

// ---- 3. Ledger
const REST = [[/exercis|projects$|try it out|^examples/i, 'Source of ideas for problems and exam questions; every one is rewritten with new numbers and context'], [/summary|final remarks|conclusions?$|wrapping/i, 'No new material; its points are in the lesson recalls and the reading guide'], [/further reading|references|bibliograph|notes and|software|thank you/i, 'Pointers to other books and code; listed in the reading guide']]
const depth = (s) => !s.lessons.length ? '' : s.lessons.some((x) => x.mark === '') ? 'full' : s.lessons.some((x) => x.mark === '~') ? 'short' : 'overview'
let rows = 0, taught = 0; const count = { full: 0, short: 0, overview: 0, guide: 0 }
const md = ['# M1 coverage ledger', '', 'Generated by `build-plan.mjs` from `outline.mjs`. Pages are PDF pages. **Full**: taught and practised. **Short**: the idea is taught, not every detail. **Overview**: one lesson says what it is for and when to open the book, with cards. Lesson IDs drop the `m1-` prefix.', '']
for (const k in sections) {
  md.push(`## ${books[k]}`, '', '| Section | Title | Pages | Depth | Lessons, or why not |', '|---|---|---|---|---|')
  for (const s of sections[k]) {
    const subs = sections[k].filter((x) => x.ch === s.ch && x.sec > 0)
    const chapterOnly = s.sec === 0 && subs.length > 0
    if (chapterOnly) { md.push(`| **${s.ch}** | **${s.title}** | ${s.page}-${Math.max(...subs.map((x) => x.end))} | | |`); continue }
    rows++; const d = depth(s); let where = [...new Set(s.lessons.map((x) => x.id.replace('m1-', '')))].join(', ')
    if (!d) { const r = REST.find(([re]) => re.test(s.title)); if (r) { where = r[1]; count.guide++ } else errors.push(`No lesson for ${k} ${s.ch}.${s.sec} ${s.title} (p. ${s.page})`) } else { count[d]++; taught++ }
    md.push(`| ${s.ch}${s.sec ? '.' + s.sec : ''} | ${s.title.replace(/\|/g, '/')} | ${s.page === s.end ? s.page : `${s.page}-${s.end}`} | ${d || 'guide'} | ${where} |`)
  }
  md.push('')
}
fs.writeFileSync('authoring/m1/ledger.md', md.join('\n'))

// ---- 4. Figures: essential ones are redrawn, the rest follow the depth of their section
const fg = ['# M1 figure plan', '', 'Generated by `build-plan.mjs`. **Essential**: redrawn as a widget I can work with. **Helpful**: look at it in the book while reading. **Skip**: the section is only covered briefly, or the figure is a photo, a listing or a result plot. F is a figure, T a table.', '']
const total = { e: 0, h: 0, s: 0 }; const used = new Set()
for (const k in files) {
  const f = `${raw}${files[k]}.figs.tsv`; const list = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => { const [id, p] = l.split('\t'); return { id: id.replace('-', '.'), p: +p } }) : []
  fg.push(`## ${books[k]}`, '')
  if (!list.length) { fg.push(k === 'LA' ? 'Figures are unnumbered plots made by the book\'s code. Essential: the g-h plots (ch. 2) as `plot`, the belief histograms (ch. 3) as `belief`, the Gaussian products and covariance ellipses (ch. 6-7) as `gaussian-update`, the sigma points (ch. 11) as `gaussian-update`. The rest: helpful.' : 'Figure numbers are listed when unit 2 is built. Essential: frames in the plane (3.1) and wheel geometry (13.3) as `vessel-frame`. Chapters 4-12: skip, covered as an overview.', ''); continue }
  fg.push('| Chapter | Essential, and the widget | Helpful | Skip |', '|---|---|---|---|')
  const chs = [...new Set(list.map((x) => x.id.slice(1).split('.')[0]))]
  for (const c of chs) {
    const e = [], h = [], s = []
    for (const x of list.filter((y) => y.id.slice(1).split('.')[0] === c)) {
      const w = essential[`${k} ${x.id}`]
      if (w) { used.add(`${k} ${x.id}`); e.push(`${x.id} \`${w}\``); total.e++; continue }
      const sec = [...sections[k]].reverse().find((y) => y.page <= x.p && y.ch === c && y.sec > 0) ?? sections[k].find((y) => y.ch === c)
      if (sec && depth(sec) === 'full') { h.push(x.id); total.h++ } else { s.push(x.id); total.s++ }
    }
    fg.push(`| ${c} | ${e.join(', ') || '-'} | ${h.join(' ') || '-'} | ${s.join(' ') || '-'} |`)
  }
  fg.push('')
}
for (const key in essential) if (!used.has(key)) errors.push(`Essential figure ${key} was not found in the book`)
fs.writeFileSync('authoring/m1/figures.md', fg.join('\n'))

// ---- 5. The outline inside plan.md
const LEVEL = { R: 'remember', U: 'understand', A: 'apply', C: 'analyse or create' }
const ol = units.flatMap((u, i) => {
  const ls = lessons.filter((l) => l.unit === i)
  return [`#### Unit ${i + 1}: ${u.title}`, '', `${u.why} ${ls.length} lessons, ${ls.reduce((n, l) => n + l.minutes, 0)} minutes.`, '', '| Lesson | Min | You can... | Level | Covers |', '|---|---|---|---|---|', ...ls.map((l, j) => `| ${j + 1}. ${l.title} | ${l.minutes} | ${l.objective} | ${LEVEL[l.level]} | ${l.covers.replace(/;/g, ' ·')} |`), '']
})
if (fs.existsSync('authoring/m1/plan.md')) {
  const p = fs.readFileSync('authoring/m1/plan.md', 'utf8'); const [s, e] = ['<!-- outline:start -->', '<!-- outline:end -->']
  if (!p.includes(s) || !p.includes(e)) errors.push('plan.md has lost its outline markers')
  else fs.writeFileSync('authoring/m1/plan.md', p.slice(0, p.indexOf(s) + s.length) + '\n\n' + ol.join('\n') + '\n' + p.slice(p.indexOf(e)))
}

// ---- 5. Numbers for the plan
const sum = (a) => a.reduce((n, l) => n + l.minutes, 0)
const pages = (d) => Object.values(sections).flat().filter((s) => depth(s) === d).reduce((n, s) => n + s.end - s.page + 1, 0)
console.log(JSON.stringify({ units: units.length, lessons: lessons.length, minutes: sum(lessons), levels: Object.fromEntries([...'RUAC'].map((v) => [v, lessons.filter((l) => l.level === v).length])), sections: rows, taught, count, figures: total, pagesFull: pages('full'), pagesShort: pages('short'), gapLessons: lessons.filter((l) => l.gaps.length).length, gapOnly: lessons.filter((l) => l.gaps.length && !l.refs.length).length }))
fs.writeFileSync(raw + 'lessons.json', JSON.stringify(lessons))
if (errors.length) { console.error(errors.length + ' problems:\n' + errors.slice(0, 80).join('\n')); process.exit(1) }
console.log('Every section has a lesson or a reason.')
