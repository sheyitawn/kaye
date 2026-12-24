import { useEffect, useState } from 'react'
import { CUFF, cuffRight, taps, type CuffSetup, type Marks } from '../engine/water'
import { heartbeat } from '../ui/sound'
import { Goal } from './Goal'

/** Pump up the cuff, let the air out, and note when the tapping starts and when it stops. */
export function Cuff({ params: p }: { params: CuffSetup }) {
  const [i, setI] = useState(0), [mm, setMm] = useState(CUFF[0]), [open, setOpen] = useState(false), [beat, setBeat] = useState(0), [marks, setMarks] = useState<Marks[]>(() => p.people.map(() => ({})))
  const who = p.people[i], m = marks[i], solved = p.people.every((w, k) => cuffRight(w, marks[k])), here = cuffRight(who, m), full = m.top !== undefined && m.bottom !== undefined, loud = open && taps(who, mm)
  useEffect(() => {
    if (!open) return
    const t = setInterval(() => setMm((v) => { const next = Math.max(CUFF[0], v - 3); if (next <= CUFF[0]) setOpen(false); return next }), 560)
    return () => clearInterval(t)
  }, [open])
  useEffect(() => { if (loud) { heartbeat(); setBeat((b) => b + 1) } }, [mm, loud])
  const note = (k: 'top' | 'bottom') => setMarks(marks.map((q, n) => (n === i ? { ...q, [k]: mm } : q)))
  const go = (k: number) => { setOpen(false); setMm(CUFF[0]); setI(k) }
  const y = (v: number) => 176 - ((v - CUFF[0]) / (CUFF[1] - CUFF[0])) * 154, fat = 13 + (11 * (mm - CUFF[0])) / (CUFF[1] - CUFF[0])
  return (
    <div className="plot">
      <div className="chips" style={{ marginBottom: 8 }}>{p.people.map((w, k) => <button key={w.name} type="button" className="chip" aria-pressed={k === i} onClick={() => go(k)}>{w.name}{cuffRight(w, marks[k]) ? ' ✓' : ''}</button>)}</div>
      <svg viewBox="0 0 340 200" role="img" aria-label={`The cuff is at ${mm}. ${loud ? 'You hear tapping.' : 'You hear nothing.'}`}>
        <path d="M20,150C58,132 88,124 128,122S184,122 204,117" stroke="color-mix(in srgb, var(--gold) 55%, var(--ink-3))" strokeWidth={34} strokeLinecap="round" fill="none" />
        <circle cx={212} cy={115} r={18} fill="color-mix(in srgb, var(--gold) 55%, var(--ink-3))" />
        <g style={{ transition: 'all 0.3s' }}><rect x={62} y={134 - fat - 8} width={62} height={2 * fat + 8} rx={13} fill="var(--plot-1)" stroke="var(--edge)" strokeWidth={2} transform="rotate(-8 93 130)" /></g>
        <path d="M118,146C128,186 196,200 254,174" stroke="var(--ink-3)" strokeWidth={4} fill="none" />
        <circle cx={158} cy={120} r={11} fill="var(--surface)" stroke="var(--ink-2)" strokeWidth={4} />
        <path d="M158,109C158,70 128,60 112,44M158,109C158,70 186,62 196,44" stroke="var(--ink-2)" strokeWidth={4} fill="none" strokeLinecap="round" />
        {loud && <g key={beat} style={{ animation: 'pop 0.4s ease-out', transformOrigin: '158px 120px' }}><circle cx={158} cy={120} r={19} fill="none" stroke="var(--red)" strokeWidth={4} /><text x={158} y={96} textAnchor="middle" className="svg-text halo" fontSize={16} fontWeight={800}>tap</text></g>}
        <g transform="translate(252 0)">
          <rect y={16} width={22} height={166} rx={10} fill="var(--surface)" stroke="var(--edge)" strokeWidth={2} />
          <rect x={5} y={y(mm)} width={12} height={180 - y(mm)} rx={5} fill="var(--red)" style={{ transition: 'y 0.4s linear, height 0.4s linear' }} />
          {[40, 80, 120, 160, 200].map((v) => <g key={v}><path d={`M22,${y(v)}h6`} stroke="var(--ink-3)" strokeWidth={2} /><text x={31} y={y(v) + 4} className="svg-text halo" fontSize={11.5}>{v}</text></g>)}
          {([['top', m.top], ['bottom', m.bottom]] as const).map(([k, v]) => v !== undefined && <g key={k}><path d={`M-3,${y(v)}H28`} stroke="var(--gold)" strokeWidth={3} /><text x={-7} textAnchor="end" y={y(v) + 5} className="svg-text halo" fontSize={14} fontWeight={800}>{v}</text></g>)}
        </g>
      </svg>
      <div className="chips" style={{ margin: '4px 0 10px' }}>
        <button type="button" className="btn small" onClick={() => { if (open) setOpen(false); else { if (mm <= CUFF[0]) { setMm(CUFF[1]); setMarks(marks.map((q, n) => (n === i && !here ? {} : q))) } setOpen(true) } }}>{open ? 'Hold' : mm <= CUFF[0] ? 'Pump up' : 'Let air out'}</button>
        <button type="button" className="btn small ghost" disabled={mm <= CUFF[0]} onClick={() => note('top')}>First tap</button>
        <button type="button" className="btn small ghost" disabled={mm <= CUFF[0] || m.top === undefined || mm >= m.top} onClick={() => note('bottom')}>Taps gone</button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        <div><span>Cuff <b>{mm}</b></span>{full && <span>{who.name}: <b>{m.top} over {m.bottom}</b></span>}</div>
        {full && <div><span>{here ? `Exactly: ${who.say}` : 'That’s not where the tapping starts and stops. Pump up again, and listen.'}</span></div>}
        {solved && p.done && <div><span>{p.done}</span></div>}
      </div>
    </div>
  )
}
