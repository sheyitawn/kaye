import { useState } from 'react'
import { switchesAt, switchesSolved, switchesStart, type SwitchesSetup } from '../engine/small'
import { Goal } from './Goal'

/** A few things that are there or missing, and what that does to the body. */
export function Switches({ params: p }: { params: SwitchesSetup }) {
  const [on, setOn] = useState(() => switchesStart(p)), row = switchesAt(p, on), solved = switchesSolved(p, on)
  return (
    <div className="plot">
      <div style={{ display: 'grid', gap: 8 }}>
        {p.switches.map((s, i) => (
          <button key={s.label} type="button" role="switch" aria-checked={on[i]} aria-label={`${s.label}: ${on[i] ? s.on : s.off}`} onClick={() => setOn(on.map((v, k) => (k === i ? !v : v)))} className="row between" style={{ minHeight: 48, padding: '6px 12px', borderRadius: 14, border: `2px solid ${on[i] ? 'var(--blue)' : 'var(--line)'}`, background: on[i] ? 'var(--soft-blue)' : 'var(--surface)', cursor: 'pointer', textAlign: 'left', color: 'var(--ink)' }}>
            <span className="small"><b>{s.label}</b><br />{on[i] ? s.on : s.off}</span>
            <span aria-hidden style={{ flex: 'none', width: 46, height: 26, borderRadius: 13, position: 'relative', background: on[i] ? 'var(--blue)' : 'var(--ink-3)', transition: 'background 0.2s' }}><i style={{ position: 'absolute', top: 3, left: on[i] ? 23 : 3, width: 20, height: 20, borderRadius: 10, background: 'var(--surface)', transition: 'left 0.2s' }} /></span>
          </button>
        ))}
      </div>
      <div aria-live="polite" style={{ display: 'grid', gap: 6, margin: '12px 0' }}>
        {p.lamps.map((l, i) => {
          const v = row?.show[i] ?? '', well = l.good.includes(v)
          return (
            <div key={l.label} className="row" style={{ gap: 10, alignItems: 'center', padding: '7px 12px', borderRadius: 12, background: 'var(--surface-2)' }}>
              <svg viewBox="0 0 20 20" width={20} height={20} aria-hidden style={{ flex: 'none', display: 'inline-block', width: 20, height: 20 }}>
                <circle cx={10} cy={10} r={9} fill={well ? 'var(--gold)' : 'var(--surface)'} stroke={well ? 'var(--gold)' : 'var(--red)'} strokeWidth={2} />
                {well ? <path d="M5.8,10.4l3,3l5.4,-6" fill="none" stroke="var(--surface)" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /> : <path d="M10,5.2v6M10,14.4v0.3" stroke="var(--red)" strokeWidth={2.4} strokeLinecap="round" />}
              </svg>
              <span className="small" style={{ flex: 1 }}>{l.label}</span><b className="small" style={{ textAlign: 'right' }}>{v}</b>
            </div>
          )
        })}
      </div>
      {row && <p className="small" style={{ margin: '0 0 10px' }}>{row.say}</p>}
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        {solved && p.done && <div><span>{p.done}</span></div>}
      </div>
    </div>
  )
}
