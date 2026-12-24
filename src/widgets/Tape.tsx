import { useState } from 'react'
import { SENT, tapeRight, tapeSolved, type TapeSetup } from '../engine/protein'
import { Goal } from './Goal'

const LO = 95, HI = 155, X = (mm: number) => 18 + ((Math.max(LO, Math.min(HI, mm)) - LO) / (HI - LO)) * 196
/** Children between six months and five years: the band round the arm, and a thumb pressed on both feet. Who has to go where? */
export function Tape({ params: p }: { params: TapeSetup }) {
  const [picks, setPicks] = useState<(number | undefined)[]>(() => p.kids.map(() => undefined)), all = picks.every((v) => v !== undefined), solved = tapeSolved(p, picks)
  return (
    <div className="plot">
      {p.kids.map((k, i) => (
        <div key={k.name} className="claim-slot" role="group" aria-label={k.name}>
          <span className="small"><b>{k.name}</b>{k.note && `, ${k.note}`}</span>
          <svg viewBox="0 0 340 66" role="img" aria-label={`Arm band ${k.mm} millimetres. ${k.dent ? 'The thumb leaves a dent in both feet.' : 'The thumb leaves no dent in the feet.'}`}>
            <rect x={18} y={26} width={X(115) - 18} height={16} fill="var(--red)" opacity={0.85} /><rect x={X(115)} y={26} width={X(125) - X(115)} height={16} fill="var(--gold)" /><rect x={X(125)} y={26} width={214 - X(125)} height={16} fill="var(--soft-blue)" />
            {[115, 125].map((m) => <text key={m} x={X(m)} y={57} textAnchor="middle" className="svg-text" fontSize={10}>{m}</text>)}
            <path d={`M${X(k.mm)},24v20`} stroke="var(--ink)" strokeWidth={3} strokeLinecap="round" /><text x={X(k.mm)} y={18} textAnchor="middle" className="svg-text halo" fontSize={12} fontWeight={800}>{k.mm} mm</text>
            <path d={`M252,8v22q0,10 -10,14q-8,4 -2,9h66q8,-1 7,-9q-2,-9 -20,-11q-14,-2 -14,-12v-13`} fill="var(--soft-gold)" stroke="var(--ink-2)" strokeWidth={2} strokeLinejoin="round" />
            {k.dent && <><ellipse cx={287} cy={37} rx={8} ry={4.6} fill="var(--ink-2)" opacity={0.55} /><path d="M278,34q9,8 18,2" fill="none" stroke="var(--ink)" strokeWidth={1.6} /></>}
            <text x={276} y={64} textAnchor="middle" className="svg-text" fontSize={10}>{k.dent ? 'dent stays, both feet' : 'no dent'}</text>
          </svg>
          <div className="chips">{SENT.map((t, j) => <button key={t} type="button" className="chip" aria-pressed={picks[i] === j} onClick={() => setPicks((o) => o.map((v, q) => (q === i ? j : v)))}>{t}</button>)}</div>
        </div>
      ))}
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        {all && !solved && <div><span>right so far <b>{tapeRight(p, picks)}</b> of {p.kids.length}</span></div>}
        {solved && p.done && <div><span>{p.done}</span></div>}
      </div>
    </div>
  )
}
