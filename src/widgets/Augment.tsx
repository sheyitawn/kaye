import { useState } from 'react'
import { augmentSolved, changesOf, type AugmentSetup } from '../engine/seeMore'
import { play } from '../ui/sound'
import { Bottle } from './Bottle'
import { Goal } from './Goal'

/** One picture from the boat, changed in every way you allow. Which changes could really happen out there? */
export function Augment({ params: p }: { params: AugmentSetup }) {
  const [on, setOn] = useState<boolean[]>(p.changes.map(() => false)), [n, setN] = useState(1), [last, setLast] = useState(-1), c = changesOf(p.changes.filter((_, i) => on[i]).map((q) => q.kind), n), grey = Math.round(128 * Math.abs(c.light - 1) * 1.6)
  const tap = (i: number) => { setOn(on.map((v, j) => (j === i ? !v : v))); setLast(i); play('tap') }
  return (
    <div className="plot">
      <svg viewBox="0 0 340 214" role="img" aria-label={`The picture with ${on.filter(Boolean).length} changes`}>
        <defs><clipPath id="aug-clip"><rect width={340} height={214} rx={8} /></clipPath><filter id="aug-look" x="0" y="0" width="1" height="1"><feGaussianBlur stdDeviation={c.blur} /><feColorMatrix type="hueRotate" values={String(c.hue)} /></filter></defs>
        <g clipPath="url(#aug-clip)">
          <g filter="url(#aug-look)">
            <rect width={340} height={214} fill="#9fb7c4" />
            <g transform={`translate(${170 + c.dx} ${107 + c.dy}) rotate(${c.turn}) scale(${c.zoom * c.flip} ${c.zoom * c.up}) translate(-170 -107)`}>
              <rect x={-200} y={-200} width={740} height={262} fill="#d9e4ea" /><rect x={-200} y={62} width={740} height={400} fill="#5f8fa6" />
              <path d="M-200,62V46l60,-8 50,10 70,-22 40,16 90,-6 40,14 80,-20 60,18 90,-10 160,8V62Z" fill="#6b7f62" />
              {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M${-60 + ((i * 97) % 440)},${76 + ((i * 29) % 160)}q9,-6 18,0t18,0`} fill="none" stroke="#a9c8d6" strokeWidth={2} />)}
              <Bottle x={222} y={136} h={78} turn={52} body="#3f7fd0" cap="#c9402c" />
              <path d="M70,150q14,-18 30,-4t34,-2q10,10 -4,18t-34,4q-24,4 -26,-16Z" fill="#4d6b3a" />
              <rect x={184} y={101} width={78} height={70} fill="none" stroke="#e0531f" strokeWidth={3} />
            </g>
          </g>
          {c.light !== 1 && <rect width={340} height={214} fill={c.light > 1 ? '#fff' : '#000'} fillOpacity={grey / 255 + 0.12} />}
          {c.glare > 0 && <ellipse cx={c.spot[0]} cy={c.spot[1]} rx={74} ry={17} fill="#fff" fillOpacity={c.glare} />}
          {c.noise > 0 && Array.from({ length: 500 }, (_, i) => <rect key={i} x={(i * 137.5 + n * 31) % 340} y={(i * 73.3 + n * 17) % 214} width={2.4} height={2.4} fill={i % 2 ? '#fff' : '#000'} fillOpacity={c.noise} />)}
        </g>
      </svg>
      <div className="chips" style={{ margin: '8px 0' }}>{p.changes.map((q, i) => <button key={q.name} type="button" className="chip" aria-pressed={on[i]} onClick={() => tap(i)}>{q.name}</button>)}</div>
      <div className="row" style={{ gap: 8, marginTop: 10 }}><button type="button" className="btn small primary" disabled={!on.some(Boolean)} onClick={() => setN(n + 1)}>Another picture</button></div>
      <div className="plot-read" aria-live="polite"><Goal goal={p.goal} solved={augmentSolved(p, on)} />{last >= 0 && <div><span>{p.changes[last].name}: {p.changes[last].why}</span></div>}</div>
    </div>
  )
}
