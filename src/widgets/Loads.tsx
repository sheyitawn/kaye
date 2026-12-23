import { useState } from 'react'
import { loadsAt, loadsSolved, type LoadsSetup } from '../engine/steerPics'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type LoadsParams = Omit<LoadsSetup, 'sliders'> & { sliders: Slider[]; /** Seconds to look at. */ T?: number; /** Only one load. */ single?: boolean }
const [ON, TWO] = ['var(--plot-1)', 'var(--plot-2)']

/** Two loads on ropes under one trolley of a port crane. */
export function Loads({ params }: { params: LoadsParams }) {
  const T = params.T ?? 12
  const [set, setSet] = useState(() => startValues(params.sliders))
  const l = loadsAt(params, set)
  const [t, bar] = useFilm(T, 1, 1.2)
  const [k, top, gap] = [44, 30, params.single ? 0 : 54]
  // The camera goes along with the trolley. The marks on the beam show that it moves.
  const x = 170, off = (l.trolley(t) * k) % 34
  const load = (at: number, len: number, a: number, color: string, name: string) => {
    const s = Math.sin((a * Math.PI) / 180), c = Math.cos((a * Math.PI) / 180), [lx, ly] = [at + s * len * k, top + 12 + c * len * k]
    return (
      <g key={name}>
        <path d={`M${at},${top + 12}L${lx},${ly}`} stroke="var(--ink-2)" strokeWidth={2} />
        <rect x={lx - 15} y={ly} width={30} height={20} rx={3} fill={color} transform={`rotate(${-a} ${lx} ${ly})`} />
        {!params.single && <text x={lx} y={ly + 14} textAnchor="middle" fontSize={11} fontWeight={800} fill="var(--surface)" transform={`rotate(${-a} ${lx} ${ly})`}>{name}</text>}
      </g>
    )
  }
  const H = 78, gy = (v: number, m: number) => H / 2 - (v / m) * (H / 2 - 8), n = 240
  const most = Math.max(6, ...[l.l1, ...(params.single ? [] : [l.l2])].map((len) => Math.max(...Array.from({ length: n + 1 }, (_, i) => Math.abs(l.lean(len, (i / n) * T))))))
  const curve = (len: number) => Array.from({ length: n + 1 }, (_, i) => `${i ? 'L' : 'M'}${(10 + (i / n) * 320).toFixed(1)},${gy(l.lean(len, (i / n) * T), most).toFixed(1)}`).join('')
  return (
    <div className="plot">
      <svg viewBox="0 0 340 196" role="img" aria-label={`Lean ${num(l.lean(l.l1, t), 0)} and ${num(l.lean(l.l2, t), 0)} degrees`}>
        <path d="M0,18H340" stroke="var(--ink-3)" strokeWidth={5} />
        {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${i * 34 - off},10v16`} stroke="var(--line)" strokeWidth={2} />)}
        <rect x={x - gap - 18} y={20} width={2 * gap + 36} height={14} rx={4} fill="var(--ink-2)" />
        {load(x - gap, l.l1, l.lean(l.l1, t), ON, '1')}
        {!params.single && load(x + gap, l.l2, l.lean(l.l2, t), TWO, '2')}
      </svg>
      <svg viewBox={`0 0 340 ${H + 14}`} aria-hidden="true">
        <path d={`M10,${H / 2}H330`} stroke="var(--edge)" />
        <path d={`M${10 + (t / T) * 320},4V${H - 4}`} stroke="var(--ink-3)" strokeDasharray="3 3" />
        {!params.single && <path d={curve(l.l2)} fill="none" stroke={TWO} strokeWidth={2.2} strokeDasharray={Math.abs(l.l1 - l.l2) < 1e-9 ? '6 5' : undefined} />}
        <path d={curve(l.l1)} fill="none" stroke={ON} strokeWidth={2.2} strokeDasharray={!params.single && Math.abs(l.l1 - l.l2) < 1e-9 ? '6 5' : undefined} strokeDashoffset={5.5} />
        <text x={10} y={H + 11} className="svg-text" fontSize={10}>lean over {T} s</text>
        <text x={330} y={H + 11} textAnchor="end" className="svg-text" fontSize={10}>±{num(most, 0)}°</text>
      </svg>
      {bar}
      <Sliders sliders={params.sliders} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={loadsSolved(params, set)} />
        <div>
          <span>{params.single ? 'the load keeps' : 'load 1 keeps'} swinging by <b>{num(l.one, 1)}°</b></span>
          {!params.single && <span>load 2 by <b>{num(l.two, 1)}°</b></span>}
        </div>
      </div>
    </div>
  )
}
