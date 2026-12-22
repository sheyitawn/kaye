import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { catalogEntries } from '../content'
import { getSettings, updateSettings } from '../db/actions'
import type { BookStatus } from '../db/db'
import { KindPill, PageHeader, ReadKey, ReadTag } from '../ui/common'

export const BOOK_STATUSES: { id: BookStatus; label: string }[] = [
  { id: 'to-buy', label: 'To buy' },
  { id: 'owned', label: 'Owned' },
  { id: 'uploaded', label: 'Uploaded' },
  { id: 'reading', label: 'Reading' },
  { id: 'done', label: 'Done' },
]

/** Books are keyed by title, so the same book listed under two modules shares one status. */
export function bookKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function LibraryScreen() {
  const settings = useLiveQuery(getSettings, [])
  const [filter, setFilter] = useState<BookStatus | 'all'>('all')
  if (!settings) return null
  const status = (title: string): BookStatus => settings.bookStatus[bookKey(title)] ?? 'to-buy'
  const set = (title: string, s: BookStatus) => void updateSettings({ bookStatus: { ...settings.bookStatus, [bookKey(title)]: s } })
  const all = catalogEntries().flatMap((e) => e.books.map((b) => b.title))
  const unique = [...new Set(all.map(bookKey))]
  const counts = BOOK_STATUSES.map((s) => ({ ...s, n: unique.filter((k) => (settings.bookStatus[k] ?? 'to-buy') === s.id).length }))

  return (
    <div>
      <PageHeader title="Library" sub={`${unique.length} books across the year. Track what you have.`} back="today" />
      <div className="tabs" role="group" aria-label="Filter by status">
        <button aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
          All {unique.length}
        </button>
        {counts.map((c) => (
          <button key={c.id} aria-pressed={filter === c.id} onClick={() => setFilter(c.id)}>
            {c.label} {c.n}
          </button>
        ))}
      </div>
      <ReadKey style={{ margin: '0 0 12px' }} />
      <div className="stack">
        {catalogEntries().map((e) => {
          const books = e.books.filter((b) => filter === 'all' || status(b.title) === filter)
          if (!books.length) return null
          return (
            <div key={e.id} className="card">
              <div className="row wrap" style={{ gap: 6, marginBottom: 4 }}>
                <strong>
                  {e.order}. {e.title}
                </strong>
                <KindPill kind={e.kind} />
              </div>
              <ul className="list">
                {books.map((b) => (
                  <li key={b.title} className="row" style={{ alignItems: 'center' }}>
                    <div className="grow">
                      <div style={{ fontWeight: 500 }}>
                        {b.title} {b.core && <span className="pill primary">core</span>} <ReadTag read={b.read} />
                      </div>
                      {b.authors && <div className="tiny muted">{b.authors}</div>}
                    </div>
                    <select aria-label={`Status of ${b.title}`} value={status(b.title)} onChange={(ev) => set(b.title, ev.target.value as BookStatus)} style={{ width: 120 }}>
                      {BOOK_STATUSES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </div>
  )
}
