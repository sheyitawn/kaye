import { useMemo, useState } from 'react'
import { bedAuto, bedDrive, bedMean, bedNear, bedSolved, bedSound, bedStart, type SeabedSetup } from '../engine/evidence'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type SeabedParams = Omit<SeabedSetup, 'sliders'> & { sliders?: Slider[]; /** Shows the boat from the start. */ show?: boolean; drive?: string }
const [W, L, R] = [340, 8, 332]
const [TOP, BASE, WATER, DEEP] = [14, 104, 124, 204]

/** A row of cells along a canal: above, how much you believe the boat is there; below, the map of the bed. Sound, drive, and watch. */
export function Seabed({ params }: { params: SeabedParams }) {
  const { depth, cell, auto } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [s, setS] = useState(() => bedStart(params))
  const [show, setShow] = useState(!!params.show || !!auto)
  const now = useMemo(() => (auto ? bedAuto(params, set) : s), [s, set])
  const n = depth.length
  const w = (R - L) / n
  const X = (i: number) => L + w * (i + 0.5)
  const top = Math.max(0.2, ...now.bel)
  const most = Math.max(...depth) * 1.08
  const D = (d: number) => WATER + (d / most) * (DEEP - WATER)
  const best = now.bel.indexOf(Math.max(...now.bel))
  const solved = bedSolved(params, now)
  const bed = depth.map((d, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${D(d).toFixed(1)}`).join('')
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} 222`} role="group" aria-label={`Belief over ${n} cells of ${cell} metres. Highest at ${num((best + 0.5) * cell, 0)} metres.`}>
        <path d={`M${L},${BASE}H${R}`} stroke="var(--ink-3)" strokeWidth={1.3} />
        {now.bel.map((b, i) => <rect key={i} x={X(i) - w * 0.42} y={BASE - (b / top) * (BASE - TOP - 12)} width={w * 0.84} height={(b / top) * (BASE - TOP - 12)} rx={1.5} fill="var(--plot-1)" fillOpacity={i === best ? 1 : 0.65} />)}
        <text x={Math.max(24, Math.min(W - 24, X(best)))} y={BASE - (now.bel[best] / top) * (BASE - TOP - 12) - 4} textAnchor="middle" className="svg-text halo" fontSize={11} fontWeight={800}>{num(100 * now.bel[best], 0)}%</text>
        <path d={`M${L},${WATER}H${R}V${DEEP + 6}H${L}Z`} fill="var(--plot-2)" fillOpacity={0.14} />
        <path d={`${bed}L${R},${D(depth[n - 1])}V${DEEP + 6}H${L}V${D(depth[0])}Z`} fill="var(--ink-3)" fillOpacity={0.45} stroke="var(--ink-3)" strokeWidth={1.6} />
        <path d={`M${L},${WATER}H${R}`} stroke="var(--plot-2)" strokeWidth={2} />
        {now.heard !== undefined && !auto && <path d={`M${L},${D(now.heard)}H${R}`} stroke="var(--plot-3)" strokeWidth={1.8} strokeDasharray="5 4" />}
        {show && (
          <g transform={`translate(${X(now.at)},${WATER})`}>
            <path d="M-11,-7H11L7,2H-7Z" fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.5} />
            <path d={`M0,2V${D(depth[Math.round(now.at)]) - WATER}`} stroke="var(--ink)" strokeWidth={1.4} strokeDasharray="2 3" />
          </g>
        )}
        <text x={L} y={219} className="svg-text" fontSize={10}>0 m</text>
        <text x={W / 2} y={219} textAnchor="middle" className="svg-text" fontSize={10}>map of the bed</text>
        <text x={R} y={219} textAnchor="end" className="svg-text" fontSize={10}>{num(n * cell, 0)} m</text>
      </svg>
      {!auto && (
        <>
          <p className="small center muted" style={{ margin: '0 0 6px' }}>{now.edge ? 'The canal ends here.' : now.heard !== undefined ? `The sounder says ${num(now.heard, 1)} m (pink line).` : s.n ? 'You drove on. The belief moved and blurred.' : 'Bars: how much you believe in each place.'}</p>
          <div className="row center" style={{ gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn small" onClick={() => setS(bedSound(params, s))}>Sound</button>
            <button type="button" className="btn small" onClick={() => setS(bedDrive(params, s))}>{params.drive ?? `Drive ${num(params.step * cell, 0)} m`}</button>
            <button type="button" className="btn small ghost" onClick={() => setShow(!show)}>{show ? 'Hide the boat' : 'Show the boat'}</button>
            <button type="button" className="btn small ghost" disabled={!s.n} onClick={() => setS(bedStart(params))}>Start again</button>
          </div>
        </>
      )}
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>best guess <b>{now.bel[best] > 1.2 / now.bel.length ? `${num((best + 0.5) * cell, 0)} m` : 'none yet'}</b></span>
          {auto ? <span>off by <b>{num(Math.abs(bedMean(now) - now.at) * cell, 0)} m</b></span> : <span>presses <b>{s.n}</b></span>}
          {show && <span>belief within one cell of the boat <b>{num(100 * bedNear(now), 0)}%</b></span>}
        </div>
      </div>
    </div>
  )
}
