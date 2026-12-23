/* Live plots for the nutrition module: a food diary against the truth. kcal per day unless said otherwise. */
import { seeded } from './filters'
import { bell } from './longrun'
import type { PlotModel, Pt } from './plotModels'

const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / (l.length || 1)
/** Fourteen days of eating and what the diary says. miss: percent left out, always. slip: percent by which a day's guess is off, up or down. swing: how much the days themselves differ. days: how many you keep. */
const diary: PlotModel = (input) => {
  const p = { mean: 2300, swing: 300, miss: 0, slip: 0, days: 14, seed: 4, ...input }, dice = seeded(p.seed), day = Array.from({ length: 14 }, () => { const real = p.mean + p.swing * bell(dice), guess = bell(dice); return { real, told: real * (1 - p.miss / 100) * (1 + (p.slip / 100) * guess) } })
  const base = mean(day.map((d) => d.real)), kept = day.slice(0, p.days), told = mean(kept.map((d) => d.told))
  const line = kept.map((d, i): Pt => [i + 1, d.told])
  return { line, dots: line, refs: [{ label: 'really eaten', points: day.map((d, i): Pt => [i + 1, d.real]), near: 13 }, { label: 'the diary’s average', points: day.map((_, i): Pt => [i + 1, told]), near: 7, below: true }], out: { real: base, told, gap: told - base, days: p.days } }
}
/** How far the average of so many days typically lies from your long-run habit, in percent, when single days differ by `cv` percent. */
const manydays: PlotModel = (input) => {
  const p = { cv: 25, days: 3, ...input }, f = (n: number) => p.cv / Math.sqrt(Math.max(1, n))
  return { line: Array.from({ length: 121 }, (_, i): Pt => [1 + i / 4, f(1 + i / 4)]), dot: [p.days, f(p.days)], out: { off: f(p.days), days: p.days, cv: p.cv } }
}
export const FOOD_MODELS = { diary, manydays } satisfies Record<string, PlotModel>
