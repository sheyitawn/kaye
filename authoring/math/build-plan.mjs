// Builds ledger.md and the unit list of plan.md from outline.mjs and the extracted book texts in authoring/raw/math (local only).
// Fails if a book section has no lesson and no reason, or if a lesson points at a section that does not exist.
// Usage: node authoring/math/build-plan.mjs
import fs from 'node:fs'
import { units } from './outline.mjs'

const errors = []
const books = { ST: 'Strang, Introduction to Linear Algebra (4th ed.)', BH: 'Blitzstein & Hwang, Introduction to Probability (2nd ed.)', LA: 'Labbe, Kalman and Bayesian Filters in Python (chapters 1 to 5)', EL: '3Blue1Brown, Essence of Linear Algebra (videos, by number)' }
const pages = (f) => fs.readFileSync(`authoring/raw/math/${f}.txt`, 'utf8').split('\f')

// ---- 1. Every section of every book: {ch, sec, title, page (as printed)}
const ST = `1 Introduction to Vectors 1;1.1 Vectors and Linear Combinations 2;1.2 Lengths and Dot Products 11;1.3 Matrices 22;2 Solving Linear Equations 31;2.1 Vectors and Linear Equations 31;2.2 The Idea of Elimination 45;2.3 Elimination Using Matrices 57;2.4 Rules for Matrix Operations 68;2.5 Inverse Matrices 82;2.6 Elimination = Factorization: A = LU 96;2.7 Transposes and Permutations 108;3 Vector Spaces and Subspaces 121;3.1 Spaces of Vectors 121;3.2 The Nullspace of A: Solving Ax = 0 133;3.3 The Rank and the Row Reduced Form 145;3.4 The Complete Solution to Ax = b 156;3.5 Independence, Basis and Dimension 169;3.6 Dimensions of the Four Subspaces 185;4 Orthogonality 196;4.1 Orthogonality of the Four Subspaces 196;4.2 Projections 207;4.3 Least Squares Approximations 219;4.4 Orthogonal Bases and Gram-Schmidt 231;5 Determinants 245;5.1 The Properties of Determinants 245;5.2 Permutations and Cofactors 256;5.3 Cramer's Rule, Inverses, and Volumes 270;6 Eigenvalues and Eigenvectors 284;6.1 Introduction to Eigenvalues 284;6.2 Diagonalizing a Matrix 299;6.3 Applications to Differential Equations 313;6.4 Symmetric Matrices 331;6.5 Positive Definite Matrices 343;6.6 Similar Matrices 356;6.7 Singular Value Decomposition 364;7 Linear Transformations 376;7.1 The Idea of a Linear Transformation 376;7.2 The Matrix of a Linear Transformation 385;7.3 Diagonalization and the Pseudoinverse 400;8 Applications 410;8.1 Matrices in Engineering 410;8.2 Graphs and Networks 421;8.3 Markov Matrices, Population, and Economics 432;8.4 Linear Programming 441;8.5 Fourier Series: Linear Algebra for Functions 448;8.6 Linear Algebra for Statistics and Probability 454;8.7 Computer Graphics 460;9 Numerical Linear Algebra 466;9.1 Gaussian Elimination in Practice 466;9.2 Norms and Condition Numbers 476;9.3 Iterative Methods and Preconditioners 482;10 Complex Vectors and Matrices 494;10.1 Complex Numbers 494;10.2 Hermitian and Unitary Matrices 502;10.3 The Fast Fourier Transform 510`
const list = (k, s) => s.split(';').map((l) => { const [, ch, sec, title, p] = l.match(/^(\w+)(?:\.(\d+))? (.*) (\d+)$/); return { k, ch, sec: +(sec ?? 0), title, page: +p } })
// Blitzstein & Hwang: straight from the contents pages.
const BH = pages('blitzstein').slice(9, 13).join('\n').split(/\r?\n/).flatMap((l) => {
  const m = l.replace(/( ?\.){3,}/g, '  ').match(/^\s*(\d+|A)(?:\.(\d+))?\s+(\S.*?)\s+(\d+)\s*$/)
  return m ? [{ k: 'BH', ch: m[1], sec: +(m[2] ?? 0), title: m[3].replace(/^\*/, ''), page: +m[4] }] : []
})
// Labbe's contents have no numbers: the preface is chapter 1, as in the robotics plan.
const LA = []
{ let ch = 0, sec = 0
  for (const l of fs.readFileSync('authoring/raw/m1/labbe-kalman-filters.outline.tsv', 'utf8').split('\n')) {
    const [d, , p, t] = l.split('\t'); if (t === undefined) continue
    if (d === '0') { ch++; sec = 0; LA.push({ k: 'LA', ch: String(ch), sec: 0, title: t.trim(), page: +p }) } else if (d === '1') LA.push({ k: 'LA', ch: String(ch), sec: ++sec, title: t.trim(), page: +p })
  } }
const EL = ['Vectors, what even are they?', 'Linear combinations, span, and basis vectors', 'Linear transformations and matrices', 'Matrix multiplication as composition', 'Three-dimensional linear transformations', 'The determinant', 'Inverse matrices, column space and null space', 'Nonsquare matrices as transformations between dimensions', 'Dot products and duality', 'Cross products', 'Cross products in the light of linear transformations', 'Cramer’s rule, explained geometrically', 'Change of basis', 'Eigenvectors and eigenvalues', 'A quick trick for computing eigenvalues', 'Abstract vector spaces'].map((title, i) => ({ k: 'EL', ch: String(i + 1), sec: 0, title, page: 0 }))
const sections = { ST: list('ST', ST), BH, LA, EL }
for (const k in sections) { const s = sections[k]; s.forEach((x, i) => { x.end = Math.max(x.page, (s.slice(i + 1).find((y) => y.page > x.page)?.page ?? x.page + 8) - 1); x.lessons = [] }) }

// ---- 2. Lessons
const lessons = []
units.forEach((u, ui) => u.lessons.trim().split('\n').forEach((line, li) => {
  const [title, minutes, level, objective, covers] = line.split('|').map((s) => s.trim())
  const id = `math-u${ui + 1}-l${li + 1}`; const l = { id, unit: ui, title, minutes: +minutes, level, objective, covers }
  if (!covers || !'RUAC'.includes(level)) errors.push(`${id}: bad line`)
  if (l.minutes < 8 || l.minutes > 15) errors.push(`${id}: ${minutes} minutes is outside 8-15`)
  let k
  for (const word of (covers ?? '').replace(/;/g, ' ').split(/\s+/)) {
    if (books[word]) { k = word; continue }
    const mark = /[~^]$/.test(word) ? word.at(-1) : ''; const [ch, sec] = word.replace(/[~^]$/, '').split('.')
    const hit = sections[k].filter((s) => s.ch === ch && s.sec === +(sec ?? 0))
    if (!hit.length) { errors.push(`${id}: ${k} ${word} does not exist`); continue }
    hit.forEach((s) => s.lessons.push({ id, mark }))
  }
  lessons.push(l)
}))

// ---- 3. Ledger
const REST = [
  [/^exercises$/i, () => true, 'Source of ideas for problems and exam questions; every one is rewritten with new numbers and context'],
  [/^(recap|summary|references)/i, () => true, 'No new material; feeds the key points'],
  [/^R$/, () => true, 'The same simulations are done in Python, in the lessons named after the chapter'],
  [/./, (s) => s.k === 'LA' && +s.ch === 1, 'Preface: what the book is and how to install it'],
  [/./, (s) => s.k === 'LA' && +s.ch >= 7, 'Taught in Autonomy & Robotics, units 7 to 9, which build on this module'],
  [/./, (s) => s.k === 'LA' && s.ch === '4', 'One page that points elsewhere; least squares are unit 3'],
]
const depth = (s) => !s.lessons.length ? '' : s.lessons.some((x) => x.mark === '') ? 'full' : s.lessons.some((x) => x.mark === '~') ? 'short' : 'overview'
const count = { full: 0, short: 0, overview: 0, guide: 0 }
const md = ['# Maths On-Ramp: coverage ledger', '', 'Generated by `build-plan.mjs` from `outline.mjs`. Pages are printed pages. **Full**: taught and practised. **Short**: the idea is taught, not every detail. **Overview**: one lesson says what it is and when you would need it. **Guide**: no lesson, for the reason given.', '']
for (const k in sections) {
  md.push(`## ${books[k]}`, '', '| Section | Title | Pages | Depth | Lessons, or why not |', '|---|---|---|---|---|')
  for (const s of sections[k]) {
    if (s.sec === 0 && sections[k].some((x) => x.ch === s.ch && x.sec > 0)) { md.push(`| **${s.ch}** | **${s.title}** | ${s.page} | | |`); continue }
    const d = depth(s); let where = [...new Set(s.lessons.map((x) => x.id.replace('math-', '')))].join(', ')
    if (d) count[d]++
    else { const r = REST.find(([re, ok]) => re.test(s.title) && ok(s)); if (r) { where = r[2]; count.guide++ } else errors.push(`No lesson for ${k} ${s.ch}.${s.sec} ${s.title} (p. ${s.page})`) }
    md.push(`| ${s.ch}${s.sec ? '.' + s.sec : ''} | ${s.title.replace(/\|/g, '/')} | ${s.page ? (s.page === s.end ? s.page : `${s.page}-${s.end}`) : 'video'} | ${d || 'guide'} | ${where} |`)
  }
  md.push('')
}
fs.writeFileSync('authoring/math/ledger.md', md.join('\n'))

// ---- 4. The units in plan.md
const LEVEL = { R: 'remember', U: 'understand', A: 'apply', C: 'create or judge' }
const out = []
units.forEach((u, i) => {
  const ls = lessons.filter((l) => l.unit === i)
  out.push(`#### Unit ${i + 1}: ${u.title}`, '', `${u.why} ${ls.length} lessons, ${ls.reduce((n, l) => n + l.minutes, 0)} minutes.`, '', '| Lesson | Min | Objective | Level | Sources |', '|---|---|---|---|---|', ...ls.map((l, j) => `| ${j + 1}. ${l.title} | ${l.minutes} | ${l.objective} | ${LEVEL[l.level]} | ${l.covers} |`), '')
})
const plan = 'authoring/math/plan.md'; const a = '<!-- outline:start -->', b = '<!-- outline:end -->'
if (fs.existsSync(plan)) { const t = fs.readFileSync(plan, 'utf8'); fs.writeFileSync(plan, t.slice(0, t.indexOf(a) + a.length) + '\n\n' + out.join('\n') + '\n' + t.slice(t.indexOf(b))) }
const levels = {}; lessons.forEach((l) => (levels[l.level] = (levels[l.level] ?? 0) + 1))
console.log(JSON.stringify({ units: units.length, lessons: lessons.length, perUnit: units.map((_, i) => lessons.filter((l) => l.unit === i).length).join(' '), minutes: lessons.reduce((n, l) => n + l.minutes, 0), levels, count }))
if (errors.length) { console.log(errors.join('\n')); process.exit(1) }
console.log('Every section has a lesson or a reason.')
