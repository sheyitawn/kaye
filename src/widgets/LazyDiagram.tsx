import { useEffect, useState, type ComponentProps } from 'react'
import type { Diagram as Drawn } from './Diagram'

type Draw = typeof Drawn
let ready: Draw | null = null
let loading: Promise<void> | null = null

/** The pictures are the largest part of the app's code, so they're a download of their own. */
export const loadDiagrams = () =>
  (loading ??= import('./Diagram').then(
    (m) => void (ready = m.Diagram),
    () => void (loading = null),
  ))

/** A picture from a lesson, or a short wait for the code that draws it. */
export function Diagram(props: ComponentProps<Draw>) {
  const [Show, setShow] = useState<Draw | null>(() => ready)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (Show) return
    let on = true
    void loadDiagrams().then(() => {
      if (!on) return
      if (ready) setShow(() => ready)
      else setFailed(true)
    })
    return () => void (on = false)
  }, [Show])
  if (Show) return <Show {...props} />
  return (
    <div className="diagram-wait" role="status">
      {failed ? (
        <button className="btn small ghost" onClick={() => location.reload()}>
          The picture didn’t load. Try again
        </button>
      ) : (
        'Loading the picture…'
      )}
    </div>
  )
}
