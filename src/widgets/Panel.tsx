import { useState } from 'react'
import { panelAt, panelSolved, type PanelSetup } from '../engine/fat'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type PanelParams = Omit<PanelSetup, 'sliders'> & { sliders: Slider[] }
/** A blood test: the total is a bar, and LDL is what's left of it after HDL and a fifth of the triglycerides. */
export function Panel({ params: p }: { params: PanelParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders)), { s, vldl, fails, out } = panelAt(p, vals), solved = p.goal ? panelSolved(p, vals) : undefined, k = 316 / Math.max(300, s.total), shut = p.hide && !solved
  const parts = [{ id: 'HDL', v: s.hdl, fill: 'var(--plot-3)' }, { id: 'fifth', v: vldl, fill: 'var(--gold)' }, { id: 'LDL', v: Math.max(0, s.total - s.hdl - vldl), fill: 'var(--plot-2)' }], from = (i: number) => 12 + parts.slice(0, i).reduce((a, q) => a + q.v * k, 0)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 118" role="img" aria-label={`Total ${s.total}, HDL ${s.hdl}, triglycerides ${s.tg}${fails ? ': the short cut fails' : shut ? '' : `, LDL ${num(out.ldl, 0)}`}`}>
        <text x={12} y={17} className="svg-text" fontSize={12} fontWeight={700}>total cholesterol {s.total}</text>
        <rect x={12} y={24} width={s.total * k} height={20} rx={5} fill="var(--plot-1)" />
        {parts.map((q, i) => <rect key={q.id} x={from(i)} y={58} width={Math.max(0, q.v * k - 1.5)} height={24} rx={4} fill={fails ? 'var(--line)' : q.fill} />)}
        {!fails && parts.map((q, i) => q.v * k > 30 && <text key={q.id} x={from(i) + (q.v * k) / 2} y={98} textAnchor="middle" className="svg-text" fontSize={11.5} fontWeight={700}>{q.id === 'fifth' ? 'TG ÷ 5' : q.id}</text>)}
        {!fails && parts.map((q, i) => q.v * k > 30 && <text key={q.id} x={from(i) + (q.v * k) / 2} y={112} textAnchor="middle" className="svg-text" fontSize={11.5}>{q.id === 'LDL' && shut ? '?' : num(q.v, 0)}</text>)}
        {fails && <text x={170} y={104} textAnchor="middle" className="svg-text" fontSize={12} fontWeight={700}>triglycerides 400 or more: measure LDL itself</text>}
      </svg>
      <Readout p={{ ...p, read: shut ? p.read?.filter((r) => !['ldl', 'mmol'].includes(r.out)) : p.read }} out={out} vals={vals} onVals={setVals} solved={solved} />
    </div>
  )
}
