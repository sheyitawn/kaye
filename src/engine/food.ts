/*
 * Food in numbers, for the nutrition module: what lies on a plate, what a packet says, whom an intake is enough for,
 * and how much a heap weighs.
 */
import { anySetting, judge, starts } from './longrun'
import { met, type Quest, type Read } from './sea'
import type { Verdict } from './nearest'

type Set = Record<string, number>
export type Kind = 'starch' | 'plant' | 'protein' | 'fat' | 'sweet' | 'mixed'
/** Per 100 g: energy in kcal, grams of carbohydrate (with fibre), protein, fat, fibre, sugars and saturated fat, milligrams of sodium. */
export interface Food { name: string; kind: Kind; kcal: number; c: number; p: number; f: number; fib: number; sug?: number; sat?: number; na?: number; /** Grams of linoleic acid, of alpha-linolenic acid, and of EPA and DHA together. */ la?: number; ala?: number; lc?: number }
/** From USDA FoodData Central, SR Legacy (the number is the food's id there), unless a note says otherwise. */
export const FOODS: Record<string, Food> = {
  rice: { name: 'Rice, boiled', kind: 'starch', kcal: 130, c: 28.2, p: 2.69, f: 0.28, fib: 0.4, sug: 0.05, sat: 0.077, na: 1 }, // 168878
  yam: { name: 'Yam, boiled', kind: 'starch', kcal: 116, c: 27.5, p: 1.49, f: 0.14, fib: 3.9, sug: 0.49, sat: 0.029, na: 8 }, // 170072
  bread: { name: 'White bread', kind: 'starch', kcal: 266, c: 49.4, p: 8.85, f: 3.33, fib: 2.7, sug: 5.67, sat: 0.698, na: 490 }, // 174924
  plantain: { name: 'Plantain, fried ripe', kind: 'starch', kcal: 236, c: 40.8, p: 1.42, f: 7.51, fib: 3.2, sug: 21.8, sat: 1.82, na: 6 }, // 168200
  boiledplantain: { name: 'Plantain, boiled green', kind: 'starch', kcal: 121, c: 29.2, p: 1.09, f: 0.08, fib: 2.6, sug: 2.25, sat: 0.072, na: 2 }, // 168216
  beans: { name: 'Beans, boiled', kind: 'protein', kcal: 116, c: 20.8, p: 7.73, f: 0.53, fib: 6.5, sug: 3.3, sat: 0.138, na: 4 }, // 173759, cowpeas
  egg: { name: 'Egg, boiled', kind: 'protein', kcal: 155, c: 1.12, p: 12.6, f: 10.6, fib: 0, sug: 1.12, sat: 3.27, na: 124 }, // 173424
  chicken: { name: 'Chicken, roasted', kind: 'protein', kcal: 239, c: 0, p: 27.3, f: 13.6, fib: 0, sug: 0, sat: 3.79, na: 82 }, // 171450, meat and skin
  groundnuts: { name: 'Groundnuts, roasted', kind: 'protein', kcal: 587, c: 21.3, p: 24.4, f: 49.7, fib: 8.4, sug: 4.9, sat: 7.72, na: 6 }, // 173806
  palmoil: { name: 'Palm oil', kind: 'fat', kcal: 884, c: 0, p: 0, f: 100, fib: 0, sug: 0, sat: 49.3, na: 0 }, // 171015
  oil: { name: 'Groundnut oil', kind: 'fat', kcal: 884, c: 0, p: 0, f: 100, fib: 0, sug: 0, sat: 16.9, na: 0 }, // 171410
  sugar: { name: 'Sugar', kind: 'sweet', kcal: 387, c: 100, p: 0, f: 0, fib: 0, sug: 99.8, sat: 0, na: 1 }, // 169655
  cola: { name: 'Cola', kind: 'sweet', kcal: 42, c: 10.4, p: 0, f: 0.25, fib: 0, sug: 9.94, sat: 0, na: 3 }, // 174852
  milk: { name: 'Milk, whole', kind: 'protein', kcal: 61, c: 4.8, p: 3.15, f: 3.25, fib: 0, sug: 5.05, sat: 1.86, na: 43 }, // 171265
  evaporated: { name: 'Evaporated milk', kind: 'protein', kcal: 134, c: 10, p: 6.81, f: 7.56, fib: 0, sug: 10, sat: 4.59, na: 106 }, // 171276
  orange: { name: 'Orange', kind: 'plant', kcal: 47, c: 11.8, p: 0.94, f: 0.12, fib: 2.4, sug: 9.35, sat: 0.015, na: 0 }, // 169097
  banana: { name: 'Banana', kind: 'plant', kcal: 89, c: 22.8, p: 1.09, f: 0.33, fib: 2.6, sug: 12.2, sat: 0.112, na: 1 }, // 173944
  mango: { name: 'Mango', kind: 'plant', kcal: 60, c: 15, p: 0.82, f: 0.38, fib: 1.6, sug: 13.7, sat: 0.092, na: 1 }, // 169910
  pawpaw: { name: 'Pawpaw', kind: 'plant', kcal: 43, c: 10.8, p: 0.47, f: 0.26, fib: 1.7, sug: 7.82, sat: 0.081, na: 8 }, // 169926
  tomato: { name: 'Tomato, raw', kind: 'plant', kcal: 18, c: 3.89, p: 0.88, f: 0.2, fib: 1.2, sug: 2.63, sat: 0.028, na: 5 }, // 170457
  greens: { name: 'Greens, boiled', kind: 'plant', kcal: 23, c: 3.75, p: 2.97, f: 0.26, fib: 2.4, sug: 0.43, sat: 0.043, na: 70 }, // 168463, spinach
  watermelon: { name: 'Watermelon', kind: 'plant', kcal: 30, c: 7.55, p: 0.61, f: 0.15, fib: 0.4, sug: 6.2, sat: 0.016, na: 1 }, // 167765
  mackerel: { name: 'Mackerel, cooked', kind: 'protein', kcal: 201, c: 0, p: 25.7, f: 10.1, fib: 0, sug: 0, sat: 2.88, na: 110 }, // 171994
  beef: { name: 'Beef, stewed', kind: 'protein', kcal: 194, c: 0, p: 32.5, f: 7.14, fib: 0, sug: 0, sat: 2.87, na: 65 }, // 171205
  noodles: { name: 'Instant noodles, dry', kind: 'starch', kcal: 440, c: 60.3, p: 10.2, f: 17.6, fib: 2.9, sug: 1.98, sat: 8.12, na: 1860 }, // 171177, with the seasoning
  biscuits: { name: 'Shortbread biscuits', kind: 'sweet', kcal: 514, c: 63.8, p: 5.37, f: 26.2, fib: 1.3, sug: 21.6, sat: 8.1, na: 353 }, // 174967
  malt: { name: 'Malt drink', kind: 'sweet', kcal: 37, c: 8.05, p: 0.21, f: 0.12, fib: 0, sug: 8.05, sat: 0.024, na: 13 }, // 174863
  onion: { name: 'Onion, raw', kind: 'plant', kcal: 40, c: 9.34, p: 1.1, f: 0.1, fib: 1.7, sug: 4.24, sat: 0.042, na: 4 }, // 170000
}

/* ---------- A meal or a day ---------- */
/** One line of the plate: a food, the size of one step, and how many steps there are at the start. nova: its group, 1 to 4. */
export interface MealRow { id: string; unit: string; g: number; n?: number; min?: number; max: number; /** A drink: millilitres, not grams. */ ml?: boolean; nova?: 1 | 2 | 3 | 4; /** Another name for the food in this meal. */ name?: string }
export interface MealSetup { rows: MealRow[]; /** Foods that aren't in the table. */ own?: Record<string, Food>; read?: Read[]; goal?: Quest; /** What the picture shares out at the start. */ by?: 'g' | 'kcal'; /** Colour by processing group instead of kind of food. */ nova?: boolean }
export const foodOf = (p: Pick<MealSetup, 'own'>, id: string) => p.own?.[id] ?? FOODS[id]
export function mealAt(p: MealSetup, vals: Set) {
  const rows = p.rows.map((r) => { const food = foodOf(p, r.id), n = vals[r.id] ?? r.n ?? 0, g = n * r.g, of = (v = 0) => (v * g) / 100; return { ...r, food, n, one: r.g, g, kcal: of(food.kcal), c: of(food.c), p: of(food.p), f: of(food.f), fib: of(food.fib), sug: of(food.sug), sat: of(food.sat), na: of(food.na), la: of(food.la), ala: of(food.ala), lc: of(food.lc) } })
  const sum = (f: (r: (typeof rows)[number]) => number) => rows.reduce((a, r) => a + f(r), 0), part = (a: number, b: number) => (b > 0 ? (100 * a) / b : 0)
  const g = sum((r) => r.g), kcal = sum((r) => r.kcal), c = sum((r) => r.c), pr = sum((r) => r.p), f = sum((r) => r.f), e = 4 * c + 4 * pr + 9 * f, kind = (k: Kind) => part(sum((r) => (r.food.kind === k ? r.g : 0)), g), nova = (k: number) => part(sum((r) => (r.nova === k ? r.kcal : 0)), kcal)
  const out: Set = { g, kcal, c, p: pr, f, fib: sum((r) => r.fib), sug: sum((r) => r.sug), sat: sum((r) => r.sat), na: sum((r) => r.na), salt: (sum((r) => r.na) * 2.5) / 1000, cE: part(4 * c, e), pE: part(4 * pr, e), fE: part(9 * f, e), sE: part(9 * sum((r) => r.sat), e), la: sum((r) => r.la), ala: sum((r) => r.ala), lc: sum((r) => r.lc), dense: g ? kcal / g : 0, plant: kind('plant'), starch: kind('starch'), protein: kind('protein'), kinds: rows.filter((r) => r.g > 0).length, nova1: nova(1), nova2: nova(2), nova3: nova(3), nova4: nova(4) }
  return { rows, out }
}
const steps = (p: MealSetup) => p.rows.map((r) => ({ param: r.id, min: r.min ?? 0, max: r.max, step: 1, value: r.n ?? 0 }))
export const mealSolved = (p: MealSetup, vals: Set) => met(p.goal, mealAt(p, vals).out, vals)
/** Tries plates all over the place, at most 300,000 of them: a day with eleven foods has millions. */
export const mealGoal = (p: MealSetup): Verdict => judge(mealSolved(p, starts(steps(p))), () => {
  const all = steps(p), size = all.map((s) => s.max - s.min + 1), n = size.reduce((a, b) => a * b, 1), jump = n > 7919 && n % 7919 ? 7919 : 1
  for (let i = 0, at = 0; i < Math.min(n, 300_000); i++, at = (at + jump) % n) { let k = at; const v: Set = {}; all.forEach((s, j) => { v[s.param] = s.min + (k % size[j]); k = Math.floor(k / size[j]) }); if (mealSolved(p, v)) return true }
  return false
})

/* ---------- A packet and its panel ---------- */
export interface PacketSetup {
  name: string
  unit: 'g' | 'ml'
  /** What the whole packet holds, and what the maker calls one serving. */
  size: number
  serving: number
  /** Per 100 g or 100 ml. na in milligrams, salt in grams, the rest in grams, kcal. */
  per: { kcal: number; fat?: number; sat?: number; carb?: number; sugar?: number; fibre?: number; protein?: number; salt?: number; na?: number }
  /** A day's limit or aim for some of them: draws a bar. */
  day?: Partial<Record<keyof PacketSetup['per'], number>>
  /** At the start, and how far the slider goes (in packets). */
  eat?: number
  packs?: number
  step?: number
  goal?: Quest
}
export function packetAt(p: PacketSetup, eat: number) {
  const out: Set = { eat, servings: eat / p.serving, packs: eat / p.size }
  for (const [k, v] of Object.entries(p.per)) { out[k] = (v * eat) / 100; const d = p.day?.[k as keyof PacketSetup['per']]; if (d) out[`${k}Day`] = (100 * out[k]) / d }
  return out
}
const packetSlider = (p: PacketSetup) => [{ param: 'eat', min: 0, max: p.size * (p.packs ?? 1), step: p.step ?? 5, value: p.eat ?? p.serving }]
export const packetSolved = (p: PacketSetup, eat: number) => met(p.goal, packetAt(p, eat), { eat })
export const packetGoal = (p: PacketSetup): Verdict => judge(packetSolved(p, p.eat ?? p.serving), () => anySetting(packetSlider(p), (v) => packetSolved(p, v.eat)))

/* ---------- Words that give it away ---------- */
export interface HuntSetup { ask: string; words: { t: string; /** One of those you're looking for. */ hit?: boolean; why?: string }[]; /** What it says once all are found. */ done?: string }
export const huntAt = (p: HuntSetup, taps: number[]) => ({ found: taps.filter((i) => p.words[i].hit).length, all: p.words.filter((w) => w.hit).length, wrong: taps.filter((i) => !p.words[i].hit).length })
export const huntSolved = (p: HuntSetup, taps: number[]) => { const h = huntAt(p, taps); return h.found === h.all }
export const huntGoal = (p: HuntSetup): Verdict => judge(huntSolved(p, []), () => p.words.some((w) => w.hit) && p.words.some((w) => !w.hit))

/* ---------- Whom is it enough for? ---------- */
/** The place on the bell curve below which a share q of people lies (Acklam's formula would be overkill: halving is enough). */
function bellPlace(q: number) {
  const below = (z: number) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.39894228 * Math.exp((-z * z) / 2), tail = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z >= 0 ? 1 - tail : tail }
  let lo = -5, hi = 5
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (below(m) < q) lo = m; else hi = m }
  return (lo + hi) / 2
}
export interface NeedsSetup { /** mean: the average need. sd: how far people differ. ul: from here on it may harm. eat: what everybody gets. */ set: { mean: number; sd: number; ul?: number; eat?: number }; x: { min: number; max: number; unit: string; label: string }; people?: number; /** The lines to show. */ marks?: ('mean' | 'rda' | 'ul')[]; sliders?: { param: string; min: number; max: number; step: number; value: number }[]; read?: Read[]; goal?: Quest }
export function needsAt(p: Pick<NeedsSetup, 'set' | 'people'>, vals: Set) {
  const s = { ul: 9999, eat: 0, ...p.set, ...vals }, n = p.people ?? 40, need = Array.from({ length: n }, (_, i) => s.mean + s.sd * bellPlace((i + 0.5) / n)), enough = need.filter((v) => v <= s.eat).length
  return { s, need, rda: s.mean + 2 * s.sd, out: { eat: s.eat, met: (100 * enough) / n, enough, short: n - enough, rda: s.mean + 2 * s.sd, over: Math.max(0, s.eat - s.ul) } as Set }
}
export const needsSolved = (p: NeedsSetup, vals: Set) => met(p.goal, needsAt(p, vals).out, { ...(p.set as Set), ...vals })
export const needsGoal = (p: NeedsSetup): Verdict => judge(needsSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (v) => needsSolved(p, v)))

/* ---------- How much is that heap? ---------- */
/** A round heap on a plate, w cm across and h cm high: a slice off a ball. ml: grams in one millilitre, air between the grains and all. */
export interface HeapSetup { food: string; own?: Record<string, Food>; ml: number; set?: Set; sliders: { param: string; min: number; max: number; step: number; value: number }[]; read?: Read[]; goal?: Quest }
export function heapAt(p: HeapSetup, vals: Set) {
  const s = { w: 14, h: 3, ...p.set, ...vals }, r = s.w / 2, vol = (Math.PI * s.h * (3 * r * r + s.h * s.h)) / 6, g = vol * p.ml, food = foodOf(p, p.food)
  return { s, food, out: { ml: vol, cups: vol / 237, g, kcal: (g * food.kcal) / 100, c: (g * food.c) / 100 } as Set }
}
export const heapSolved = (p: HeapSetup, vals: Set) => met(p.goal, heapAt(p, vals).out, { ...p.set, ...vals })
export const heapGoal = (p: HeapSetup): Verdict => judge(heapSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (v) => heapSolved(p, v)))
