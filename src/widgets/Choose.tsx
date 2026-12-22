import { useState } from 'react'
import { picks, type ChooseSetup } from '../engine/chance'
import { Goal } from './Goal'

/** Pick k things. Every new way goes on the list, until you've found them all. */
export function Choose({ params }: { params: ChooseSetup }) {
  const { items, k, order } = params
  const [now, setNow] = useState<number[]>([])
  const [found, setFound] = useState<string[]>([])
  const [last, setLast] = useState('')
  const all = picks(items.length, k, order).length
  const solved = !!params.goal && found.length === all
  const key = (s: number[]) => (order ? s : [...s].sort((a, b) => a - b)).join()
  const tap = (i: number) => {
    if (now.includes(i)) return setNow(now.filter((x) => x !== i))
    const next = [...now, i]
    if (next.length < k) return setNow(next)
    setNow([])
    setLast(key(next))
    if (!found.includes(key(next))) setFound([...found, key(next)])
  }
  const word = (s: string) => s.split(',').map((i) => items[+i]).join(order ? ' → ' : ' + ')
  const sets = picks(items.length, k).map((s) => s.join())
  const row = (set: string) => found.filter((f) => f.split(',').sort((a, b) => +a - +b).join() === set)
  const repeat = !!last && found.at(-1) !== last && !now.length
  return (
    <div className="plot">
      <div className="chips" style={{ justifyContent: 'center' }}>
        {items.map((n, i) => (
          <button key={n} type="button" className="chip" aria-pressed={now.includes(i)} onClick={() => tap(i)}>
            {n}
            {order && now.includes(i) ? ` ${now.indexOf(i) + 1}` : ''}
          </button>
        ))}
      </div>
      <div className="choose-list" aria-live="polite">
        {order
          ? sets.filter((s) => row(s).length).map((s) => (
              <div key={s}>
                {row(s).map((f) => (
                  <span key={f} className={f === last ? 'new' : ''}>
                    {word(f)}
                  </span>
                ))}
              </div>
            ))
          : found.length > 0 && (
              <div>
                {found.map((f) => (
                  <span key={f} className={f === last ? 'new' : ''}>
                    {word(f)}
                  </span>
                ))}
              </div>
            )}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>
            <b style={{ color: 'var(--plot-1)' }}>{found.length}</b> {solved ? 'ways, that’s all of them' : 'found'}
            {order && found.length > 0 ? `, in ${new Set(found.map((f) => f.split(',').sort((a, b) => +a - +b).join())).size} groups` : ''}
          </span>
          {repeat && <span>You already have that one.</span>}
        </div>
      </div>
    </div>
  )
}
