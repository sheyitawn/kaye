import { useState } from 'react'
import { tankAt, tankSolved, type TankSetup } from '../engine/energy'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type TankParams = Omit<TankSetup, 'sliders'> & { sliders: Slider[] }
/** Somebody on a seat under water, hanging from a scale. The lighter they read, the more fat, or the more air. */
export function Tank({ params: p }: { params: TankParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders)), v = { kg: p.kg, under: p.under, air: p.air, ...vals }, t = tankAt(v), fat = Math.min(60, Math.max(0, t.fat)), turn = Math.min(120, Math.max(-120, (v.under / 6) * 120)), sink = 6 * Math.min(6, Math.max(0, v.under)), w = 300
  return (
    <div className="plot">
      <svg viewBox="0 0 340 236" role="img" aria-label={`A body of ${num(v.kg, 0)} kilograms reads ${num(v.under, 2)} kilograms under water: ${num(t.fat, 0)} percent fat`}>
        <path d="M14,76V186a10,10 0 0 0 10,10H216a10,10 0 0 0 10,-10V76" fill="var(--soft-blue)" stroke="var(--edge)" strokeWidth={3} />
        <path d="M15,88h210" stroke="var(--plot-1)" strokeWidth={3} strokeDasharray="10 6" />
        <circle cx={120} cy={34} r={28} fill="var(--surface)" stroke="var(--ink-2)" strokeWidth={3} />
        <g transform="translate(120 34)"><g transform={`rotate(${turn})`} style={{ transition: 'transform 0.35s' }}><path d="M0,0V-21" stroke="var(--red)" strokeWidth={4} strokeLinecap="round" /></g></g>
        <circle cx={120} cy={34} r={4} fill="var(--red)" />
        <g transform={`translate(0 ${sink * 0.35})`} style={{ transition: 'transform 0.35s' }}>
          <path d={`M120,${62 - sink * 0.35}V104M88,104h64M88,104V160M152,104V160M84,160h72`} stroke="var(--ink-3)" strokeWidth={3} fill="none" strokeLinecap="round" />
          <circle cx={120} cy={118} r={12} fill="var(--gold)" />
          <path d="M120,130V158M120,158h26M120,140h22" stroke="var(--gold)" strokeWidth={13} strokeLinecap="round" fill="none" />
          <ellipse cx={120} cy={141} rx={3 + 2.4 * v.air} ry={2 + 2 * v.air} fill="var(--surface)" stroke="var(--plot-1)" strokeWidth={1.5} />
          {Array.from({ length: 3 }, (_, i) => <circle key={i} cx={134 + 5 * (i % 2)} cy={106 - 6 * i} r={2 + i * 0.6} fill="none" stroke="var(--plot-1)" strokeWidth={1.5} opacity={v.air < 1 ? 0.2 : 0.9} />)}
        </g>
        {[['in air', `${num(v.kg, 0)} kg`], ['under water', `${num(v.under, 2)} kg`], ['density', `${num(t.density, 3)} kg/l`]].map(([a, b], i) => <g key={a} transform={`translate(236 ${26 + 42 * i})`}><text className="svg-text" fontSize={11.5}>{a}</text><text y={17} className="svg-text" fontSize={15} fontWeight={800}>{b}</text></g>)}
        <g transform="translate(20 206)"><rect width={w} height={20} rx={6} fill="var(--plot-1)" /><rect width={(w * fat) / 100} height={20} rx={6} fill="var(--gold)" style={{ transition: 'width 0.35s' }} /></g>
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--gold)' }} />fat</span><span><i style={{ background: 'var(--plot-1)' }} />everything else</span></div>
      <Sliders sliders={p.sliders} values={vals} onChange={setVals} />
      <div className="plot-read" aria-live="polite"><Goal goal={p.goal} solved={tankSolved({ ...p, goal: p.goal } as TankSetup, v)} /><div><span>Fat <b>{t.fat < 0 ? 'under 0%?' : `${num(t.fat, 0)}%`}</b></span><span>That’s <b>{num(Math.max(0, t.fatKg), 1)} kg</b></span></div></div>
    </div>
  )
}
