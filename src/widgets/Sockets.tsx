import { useState } from 'react'
import { socketFits, socketsSolved, type SocketsSetup } from '../engine/small'
import { Goal } from './Goal'

/** A line of stations, each with an empty socket. Pick a helper, then tap the socket it belongs in. */
export function Sockets({ params: p }: { params: SocketsSetup }) {
  const [filled, setFilled] = useState<(string | undefined)[]>(() => p.stations.map(() => undefined)), [held, setHeld] = useState<string>(), [said, setSaid] = useState<{ i: number; ok: boolean; text: string }>()
  const solved = socketsSolved(p, filled), hand = p.tokens.find((t) => t.id === held)
  const put = (i: number) => {
    if (filled[i] || !hand) { if (!filled[i]) setSaid({ i, ok: false, text: 'Pick a helper below first.' }); return }
    if (!socketFits(p, i, hand.id)) { setSaid({ i, ok: false, text: `Not ${hand.name}: ${hand.job}` }); return }
    setFilled(filled.map((v, k) => (k === i ? hand.id : v))); setSaid({ i, ok: true, text: p.stations[i].why })
    if (!p.stations.some((s, k) => k !== i && s.needs === hand.id && !filled[k])) setHeld(undefined)
  }
  return (
    <div className="plot">
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, position: 'relative' }}>
        {p.stations.map((s, i) => {
          const t = p.tokens.find((x) => x.id === filled[i]), here = said?.i === i
          return (
            <li key={s.title} style={{ position: 'relative', paddingBottom: i < p.stations.length - 1 ? 16 : 0 }}>
              {i < p.stations.length - 1 && <svg aria-hidden viewBox="0 0 14 18" style={{ position: 'absolute', left: 22, bottom: -1, width: 14, height: 18 }}><path d="M7,0V15M2,10l5,6l5,-6" fill="none" stroke="var(--ink-3)" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /></svg>}
              <div className="row between" style={{ gap: 10, padding: '8px 8px 8px 12px', borderRadius: 14, border: '2px solid var(--line)', background: 'var(--surface)' }}>
                <span className="small" style={{ flex: 1 }}><b>{s.title}</b><br />{s.does}</span>
                <button type="button" onClick={() => put(i)} aria-label={t ? `${s.title}: ${t.name}` : `Empty socket: ${s.title}`} style={{ flex: 'none', minWidth: 74, minHeight: 44, padding: '0 10px', borderRadius: 22, fontWeight: 800, cursor: t ? 'default' : 'pointer', color: 'var(--ink)', background: t ? 'var(--soft-gold)' : 'var(--surface-2)', border: `2px ${t ? 'solid var(--gold)' : `dashed ${here && !said?.ok ? 'var(--red)' : 'var(--ink-3)'}`}` }}>{t ? t.name : '?'}</button>
              </div>
              {here && <p role="status" className="small" style={{ margin: '6px 4px 0 12px', color: said.ok ? 'var(--ink-2)' : 'var(--red)' }}>{said.text}</p>}
            </li>
          )
        })}
      </ol>
      {!solved && <div className="chips" style={{ margin: '14px 0 4px' }}>{p.tokens.filter((t) => !filled.includes(t.id) || p.stations.some((s, k) => s.needs === t.id && !filled[k])).map((t) => <button key={t.id} type="button" className="chip" aria-pressed={t.id === held} onClick={() => { setHeld(t.id === held ? undefined : t.id); setSaid(undefined) }}>{t.name}</button>)}</div>}
      <div className="plot-read" aria-live="polite" style={{ marginTop: 10 }}>
        <Goal goal={p.goal} solved={solved} />
        {solved && p.done && <div><span>{p.done}</span></div>}
      </div>
    </div>
  )
}
