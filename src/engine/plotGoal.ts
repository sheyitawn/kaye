/* A puzzle on a live plot: move the sliders until the numbers under it are right. */
import { anySetting, judge, starts, within } from './longrun'
import { MODELS, type PlotModelName } from './plotModels'

export interface PlotPuzzle {
  model: PlotModelName
  set?: Record<string, number>
  sliders?: { param: string; min: number; max: number; step: number; value: number }[]
  /** Which outputs have to lie in which range, and which settings, too. */
  goal?: { text: string; out: Record<string, [number, number]>; set?: Record<string, [number, number]> }
}
export const reached = (goal: NonNullable<PlotPuzzle['goal']>, out: Record<string, number>, set: Record<string, number>) => Object.entries(goal.out).every(([k, w]) => within(out[k], w)) && Object.entries(goal.set ?? {}).every(([k, w]) => within(set[k], w))
export const plotSolved = (p: PlotPuzzle, vals: Record<string, number>) => !!p.goal && reached(p.goal, MODELS[p.model]({ ...p.set, ...vals }).out, { ...p.set, ...vals })
export const plotGoal = (p: PlotPuzzle) => judge(plotSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (vals) => plotSolved(p, vals)))
