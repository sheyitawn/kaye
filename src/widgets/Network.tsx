import { useState } from 'react'
import { networkState, type NetworkSetup } from '../engine/solve'
import { num, Sliders, startValues, type Slider } from './Sliders'
import { useWon } from './useWon'

export interface NetworkParams extends NetworkSetup {
  sliders: Slider[]
  text: string
  /** What stands at the nodes and what flows, e.g. ["bar", "L/s"]. */
  units?: [string, string]
}

const W = 340
const H = 230
const short = (x: number) => num(x, Math.abs(x - Math.round(x)) < 1e-6 ? 0 : 1)

/** Pipes between nodes. What flows in must flow out again, at every node. */
export function Network({ params }: { params: NetworkParams }) {
  const [set, setSet] = useState(() => startValues(params.sliders))
  const { height, flow, left, solved } = networkState(params, set)
  useWon(solved)
  const [uh, uf] = params.units ?? ['', '']
  const at = params.nodes.map((n) => [22 + (n.x / 100) * (W - 44), 24 + (n.y / 100) * (H - 48)])
  const most = Math.max(1, ...flow.map(Math.abs))
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A network. ${params.nodes.map((n, i) => `${n.name}: ${left[i] === 0 ? 'balanced' : `${short(left[i])} left over`}`).join(', ')}`}>
        {params.edges.map((e, i) => {
          const back = flow[i] < 0
          const [a, b] = back ? [at[e.to], at[e.from]] : [at[e.from], at[e.to]]
          const long = Math.hypot(b[0] - a[0], b[1] - a[1])
          const [ux, uy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
          // Beside the pipe: above a slanted one, to the right of an upright one.
          const side = Math.abs(ux) < 0.2 ? Math.sign(-uy) || 1 : Math.sign(ux)
          const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
          const still = Math.abs(flow[i]) < 0.005
          const tip = (k: number, s: number) => `${mx + ux * k - uy * s},${my + uy * k + ux * s}`
          return (
            <g key={i}>
              <path d={`M${a}L${b}`} stroke={still ? 'var(--edge)' : 'var(--plot-2)'} strokeWidth={still ? 4 : 3 + (6 * Math.abs(flow[i])) / most} strokeLinecap="round" />
              {!still && <path d={`M${tip(11, 0)}L${tip(-6, 9)}L${tip(-6, -9)}Z`} fill="var(--plot-2)" />}
              <text x={mx + side * uy * 19} y={my - side * ux * 19 + 5} textAnchor="middle" className="svg-text" fontSize={13} fontWeight={800}>
                {short(Math.abs(flow[i]))}
              </text>
            </g>
          )
        })}
        {params.nodes.map((n, i) => {
          const ok = n.fixed || Math.abs(left[i]) < 0.02
          return (
            <g key={n.name}>
              <circle cx={at[i][0]} cy={at[i][1]} r={19} fill="var(--surface)" stroke={n.fixed ? 'var(--ink-3)' : ok ? 'var(--ink)' : 'var(--plot-1)'} strokeWidth={3} strokeDasharray={ok ? undefined : '5 4'} />
              <text x={at[i][0]} y={at[i][1] + 5} textAnchor="middle" className="svg-text" fontSize={14} fontWeight={800} style={{ fill: 'var(--ink)' }}>
                {params.mode === 'pressure' ? short(height[i]) : n.name}
              </text>
              {params.mode === 'flow' && !!n.feed && (
                <text x={at[i][0]} y={at[i][1] + (n.y > 60 ? -27 : 37)} textAnchor="middle" className="svg-text" fontSize={12} fontWeight={800}>
                  {short(Math.abs(n.feed))} {n.feed > 0 ? 'in' : 'out'}
                </text>
              )}
              {params.mode === 'pressure' && (
                <text x={at[i][0]} y={at[i][1] + (n.y > 60 ? 35 : -25)} textAnchor="middle" className="svg-text" fontSize={12} fontWeight={800}>
                  {n.name}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      <Sliders sliders={params.sliders} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <div>
          <span className="hull-verdict">{solved ? 'That’s it.' : params.text}</span>
        </div>
        <div>
          {params.nodes.map((n, i) =>
            n.fixed ? null : (
              <span key={n.name}>
                {n.name}: <b>{Math.abs(left[i]) < 0.02 ? 'balanced' : `${short(Math.abs(left[i]))} ${left[i] > 0 ? 'too much' : 'too little'}`}</b>
              </span>
            ),
          )}
        </div>
        {(uh || uf) && (
          <div>
            <span className="muted">{params.mode === 'pressure' ? `In the circles: ${uh}. On the lines: ${uf}.` : `On the lines: ${uf}.`}</span>
          </div>
        )}
      </div>
    </div>
  )
}
