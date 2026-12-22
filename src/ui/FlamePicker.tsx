import { useLiveQuery } from 'dexie-react-hooks'
import { getSettings, updateSettings } from '../db/actions'
import { ownedFlames } from '../db/goals'
import { FLAMES } from '../engine/goals'
import { Icon } from './Icon'

/** The colours you can give your streak flame: Ember to start with, the rest from chests. */
export function FlamePicker() {
  const data = useLiveQuery(async () => ({ owned: await ownedFlames(), current: (await getSettings()).flame }), [])
  if (!data) return null
  const all = [{ id: undefined, name: 'Ember' }, ...FLAMES]
  return (
    <>
      <div className="section-title">Flame colour</div>
      <div className="card flame-picker" role="group" aria-label="Flame colour">
        {all.map((f) => {
          const have = !f.id || data.owned.has(f.id)
          return (
            <button
              key={f.name}
              data-flame={f.id ?? 'ember'}
              data-sound="toggle"
              aria-pressed={have && data.current === f.id}
              aria-label={have ? f.name : `${f.name}: found in chests`}
              disabled={!have}
              onClick={() => void updateSettings({ flame: f.id })}
            >
              <Icon name={have ? 'flame' : 'lock'} size={have ? 30 : 20} />
              <small>{f.name}</small>
            </button>
          )
        })}
        {data.owned.size < FLAMES.length && <p className="small muted">Find more in chests.</p>}
      </div>
    </>
  )
}
