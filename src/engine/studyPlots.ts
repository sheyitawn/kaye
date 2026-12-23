/* Live plots for the nutrition unit on evidence: diets eaten in turn, what gets printed, a dish against your blood, three towns, and how sharp an answer gets. */
import { seeded } from './filters'
import { bell } from './longrun'
import { clear, drawer } from './studies'
import type { PlotModel, Pt } from './plotModels'

const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / (l.length || 1)
/**
 * Two groups eat two diets in turn, two weeks each. diff: what diet A really does, kcal a day. carry: percent of it that is still there right after A.
 * half: days until half of that is gone. wash: days of ordinary food between the two. drift: how much everybody eats more in the second part, whatever the diet.
 * order: 0 everybody has A first, 1 half of them have B first. The line is the group with A first, the second line the group with B first.
 */
const crossed: PlotModel = (input) => {
  const p = { base: 2500, diff: 500, carry: 0, half: 4, wash: 0, drift: 0, order: 1, ...input }, days = 14, B0 = days + p.wash, left = (t: number) => ((p.diff * p.carry) / 100) * 0.5 ** (t / p.half)
  const day = Array.from({ length: days }, (_, i) => i), wash = Array.from({ length: p.wash }, (_, i) => i)
  const first = [...day.map((i): Pt => [i + 1, p.base + p.diff]), ...wash.map((i): Pt => [days + i + 1, p.base + left(i)]), ...day.map((i): Pt => [B0 + i + 1, p.base + p.drift + left(p.wash + i)])]
  const other = [...day.map((i): Pt => [i + 1, p.base]), ...wash.map((i): Pt => [days + i + 1, p.base]), ...day.map((i): Pt => [B0 + i + 1, p.base + p.drift + p.diff])]
  const part = (l: Pt[], from: number) => mean(l.filter(([x]) => x > from && x <= from + days).map(([, y]) => y)), one = part(first, 0) - part(first, B0), two = part(other, B0) - part(other, 0), told = p.order ? (one + two) / 2 : one
  return { line: first, refs: p.order ? [{ label: 'B first', points: other, near: 3, below: true }] : [], out: { told, off: told - p.diff, real: p.diff, days: 2 * days + p.wash } }
}
/** Forty studies of the same thing, as dots: how many people, and what came out. hide: percent of the results without a clear benefit that stay in the drawer. */
const printed: PlotModel = (input) => {
  const p = { real: 0.1, hide: 0, seed: 3, ...input }, all = drawer(p.seed, 40, p.real), dice = seeded(p.seed + 50), kept = all.filter((s) => { const luck = dice() * 100; return s.y - 1.96 * s.se > 0 || luck >= p.hide }), pool = (l: typeof all) => { const w = l.map((s) => 1 / s.se ** 2); return l.reduce((a, s, i) => a + w[i] * s.y, 0) / (w.reduce((a, b) => a + b, 0) || 1) }, plain = (l: typeof all) => mean(l.map((s) => s.y))
  const flat = (y: number): Pt[] => [[0, y], [430, y], [800, y]]
  return { line: flat(plain(kept)), dots: kept.map((s): Pt => [s.n, s.y]), refs: [{ label: 'what it really does', points: flat(p.real), near: 430, below: true }], out: { shown: kept.length, hidden: 40 - kept.length, told: plain(kept), all: plain(all), weighed: pool(kept), real: p.real, times: plain(kept) / p.real } }
}
/** How much is in your blood after so many portions a day, against what the cells in the dish got. */
const dish: PlotModel = (input) => {
  const p = { per: 0.2, dish: 20, eat: 2, ...input }, to = 120
  return { line: [[0, 0], [to, to * p.per]], refs: [{ label: 'in the dish', points: [[0, p.dish], [45, p.dish], [to, p.dish]], near: 45 }], dot: [p.eat, p.eat * p.per], out: { blood: p.eat * p.per, times: p.dish / (p.eat * p.per || 1e-9), need: p.dish / p.per, eat: p.eat } }
}
/** Three towns. within: how the second number changes with the first inside a town. between: how the towns themselves are placed. The line joins the towns' averages. */
const towns: PlotModel = (input) => {
  const p = { within: 2, between: 2, seed: 2, ...input }, dice = seeded(p.seed), at = [6, 9, 12], mid = (x: number) => 130 + p.between * (x - 9), refs = at.map((x, i) => ({ label: `town ${'ABC'[i]}`, points: [[x - 1.8, mid(x) - 1.8 * p.within], [x + 1.8, mid(x) + 1.8 * p.within]] as Pt[], near: x + 1.8 }))
  const dots = at.flatMap((x) => Array.from({ length: 14 }, (): Pt => { const u = 3.4 * dice() - 1.7; return [x + u, mid(x) + p.within * u + 1.6 * bell(dice)] }))
  return { line: at.map((x): Pt => [x, mid(x)]), dots, refs, out: { within: p.within, between: p.between } }
}
/** The interval round a relative risk as the groups grow. base: percent who fall ill without it. rr: what the study finds. */
const sharp: PlotModel = (input) => {
  const p = { base: 10, rr: 1.3, n: 200, ...input }, ends = (n: number) => { const a = (n * p.base) / 100, b = Math.min(n * 0.999, a * p.rr), se = Math.sqrt(1 / a - 1 / n + 1 / b - 1 / n); return [p.rr * Math.exp(-1.96 * se), p.rr * Math.exp(1.96 * se)] }, xs = Array.from({ length: 200 }, (_, i) => 50 + (i * 4950) / 199), [lo, hi] = ends(p.n)
  return { line: xs.map((n): Pt => [n, p.rr]), dot: [p.n, p.rr], refs: [{ label: 'upper end', points: xs.map((n): Pt => [n, ends(n)[1]]), near: 2600 }, { label: 'lower end', points: xs.map((n): Pt => [n, ends(n)[0]]), near: 350, below: true }, { label: 'no difference', points: [[50, 1], [2900, 1], [5000, 1]], near: 2900, below: true }], out: { lo, hi, n: p.n, sure: clear({ lo, hi }, 1) ? 1 : 0 } }
}
export const STUDY_MODELS = { crossed, printed, dish, towns, sharp } satisfies Record<string, PlotModel>
