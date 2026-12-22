import { useCallback, useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { catalogEntries } from '../content'
import { EPISODE_LABEL, loadEpisodes, type Episode } from '../content/episodes'
import { listens, setStuck } from '../db/listen'
import type { ListenRow } from '../db/db'
import { chapterOf, clock, episodeLength, fillQueue } from '../engine/listen'
import { audioHref, download, downloads, removeAllDownloads, removeDownload } from '../ui/downloads'
import { canRead, markListened, pause, play, RATES, recorded, seek, seekLine, setRate, setSleep, skip, start, usePlayer, type PlayerState } from '../ui/listen'
import { Empty, PageHeader } from '../ui/common'
import { Icon } from '../ui/Icon'
import { href } from '../router'

function useEpisodes() {
  const [data, setData] = useState<{ episodes: Episode[]; errors: string[] }>()
  useEffect(() => {
    let on = true
    loadEpisodes().then(
      (d) => on && setData(d),
      () => on && setData({ episodes: [], errors: ['The episodes didn’t load. Check the connection and open this page again.'] }),
    )
    return () => void (on = false)
  }, [])
  return data
}
const useListens = () => useLiveQuery(listens, [])
const about = (e: Episode) => `${EPISODE_LABEL[e.type]} · ${e.minutes} min`

/** Every episode, by module, with a way to fill the time you have. */
export function ListenScreen() {
  const data = useEpisodes()
  const heard = useListens()
  const [room, setRoom] = useState(0)
  const [saved, refreshSaved] = useDownloads()
  if (!data || !heard) return null
  const done = new Set(heard.map((h) => h.episodeId))
  const shown = data.episodes.filter((e) => !room || e.minutes <= room)
  const queue = room ? fillQueue(data.episodes, room, done) : []
  const unanswered = heard.find((h) => !h.stuck && Date.now() - h.time < 2 * 86_400_000)
  const last = unanswered && data.episodes.find((e) => e.id === unanswered.episodeId)
  return (
    <div>
      <PageHeader title="Listen" sub="Your modules as conversations, for walks and commutes." back="today" />
      {data.errors.length > 0 && (
        <div className="notice bad small" role="alert">
          <strong>Some episodes didn’t load.</strong> {data.errors.slice(0, 3).join('; ')}
        </div>
      )}
      {last && <Stuck row={unanswered} title={last.title} />}
      {data.episodes.length > 1 && (
        <div className="listen-fill">
          <div className="segmented" role="group" aria-label="How long have you got?">
            {[0, 15, 30, 60].map((m) => (
              <button key={m} aria-pressed={room === m} onClick={() => setRoom(m)}>
                {m ? `${m} min` : 'Any'}
              </button>
            ))}
          </div>
          {queue.length > 0 && (
            <button className="btn primary block" onClick={() => start(queue[0], queue.slice(1))}>
              Play {queue.reduce((n, e) => n + e.minutes, 0)} min{queue.length > 1 ? ` · ${queue.length} episodes` : ''}
            </button>
          )}
        </div>
      )}
      {catalogEntries().map((m) => {
        const list = shown.filter((e) => e.moduleId === m.id)
        return (
          list.length > 0 && (
            <section key={m.id}>
              <div className="section-title">{m.title}</div>
              <EpisodeList episodes={list} done={done} />
            </section>
          )
        )
      })}
      {data.episodes.length === 0 && data.errors.length === 0 && <Empty>No episodes yet.</Empty>}
      {saved.bytes > 0 && (
        <p className="small muted row between" style={{ marginTop: 20 }}>
          Downloads use {Math.max(1, Math.round(saved.bytes / 1e6))} MB
          <button className="btn small ghost" onClick={() => void removeAllDownloads().then(refreshSaved)}>
            Remove downloads
          </button>
        </p>
      )}
    </div>
  )
}

function EpisodeList({ episodes, done }: { episodes: Episode[]; done: ReadonlySet<string> }) {
  const player = usePlayer()
  return (
    <div className="card">
      <ul className="list">
        {episodes.map((e) => {
          const on = player.ep?.id === e.id && player.playing
          return (
            <li key={e.id} className="row">
              <a className="grow episode-link" href={href('listen', e.id)}>
                <strong>{e.title}</strong>
                <span className="small muted">
                  {about(e)}
                  {done.has(e.id) ? ' · heard' : ''}
                  {e.status === 'draft' ? ' · draft' : ''}
                </span>
              </a>
              <button className="round-btn" aria-label={`${on ? 'Pause' : 'Play'} ${e.title}`} onClick={() => (on ? pause() : player.ep?.id === e.id ? play() : start(e))}>
                <Icon name={on ? 'pause' : 'play'} size={22} />
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** The episodes of one module, or of one unit, on that module's own pages. */
export function ModuleEpisodes({ moduleId, unitId }: { moduleId: string; unitId?: string }) {
  const data = useEpisodes()
  const heard = useListens()
  const list = data?.episodes.filter((e) => e.moduleId === moduleId && (!unitId || e.unitId === unitId)) ?? []
  if (!heard || !list.length) return null
  return (
    <>
      {!unitId && <div className="section-title">Listen</div>}
      <div className={unitId ? 'unit-episodes' : ''}>
        <EpisodeList episodes={list} done={new Set(heard.map((h) => h.episodeId))} />
      </div>
    </>
  )
}

/** On Today, when you said you had time to listen. */
export function ListenCard({ minutes }: { minutes: number }) {
  const data = useEpisodes()
  const heard = useListens()
  if (!data?.episodes.length || !heard) return null
  const queue = fillQueue(data.episodes, minutes, new Set(heard.map((h) => h.episodeId)))
  const total = queue.reduce((n, e) => n + e.minutes, 0)
  return (
    <>
      <div className="section-title">Listen</div>
      <div className="card row">
        <a className="grow episode-link" href={href('listen')}>
          <strong>{queue.length === 1 ? queue[0].title : `${queue.length} episodes`}</strong>
          <span className="small muted">
            {total} min of the {minutes} you set aside
          </span>
        </a>
        <button className="round-btn" aria-label={`Play ${total} minutes`} onClick={() => start(queue[0], queue.slice(1))}>
          <Icon name="play" size={22} />
        </button>
      </div>
    </>
  )
}

const STUCK: { id: NonNullable<ListenRow['stuck']>; label: string }[] = [
  { id: 'lots', label: 'A lot' },
  { id: 'some', label: 'Some' },
  { id: 'nothing', label: 'Nothing' },
]

/** One tap after an episode. */
function Stuck({ row, title }: { row: ListenRow; title?: string }) {
  return (
    <div className="card stuck">
      <strong>What stuck{title ? ` from “${title}”` : ''}?</strong>
      <div className="choice-grid three">
        {STUCK.map((s) => (
          <button key={s.id} className="choice" aria-pressed={row.stuck === s.id} onClick={() => void setStuck(row.id, s.id)}>
            <b>{s.label}</b>
          </button>
        ))}
      </div>
      {row.stuck === 'nothing' && <p className="small muted">No harm done. Try it again after the lessons; it lands better with something to hang it on.</p>}
      {row.stuck === 'lots' && <p className="small muted">Say one thing from it out loud before you move on. That’s what makes it stay.</p>}
      {row.stuck === 'some' && <p className="small muted">Pick the one idea you’d want next month and make it a card.</p>}
    </div>
  )
}

function useDownloads(): [{ urls: Set<string>; bytes: number }, () => void] {
  const [d, setD] = useState<{ urls: Set<string>; bytes: number }>({ urls: new Set(), bytes: 0 })
  const refresh = useCallback(() => void downloads().then(setD, () => {}), [])
  useEffect(refresh, [refresh])
  return [d, refresh]
}

export function EpisodeScreen({ id }: { id: string }) {
  const data = useEpisodes()
  const player = usePlayer()
  const heard = useListens()
  if (!data || !heard) return null
  const ep = data.episodes.find((e) => e.id === id)
  if (!ep) return <Empty>That episode doesn’t exist.</Empty>
  const p = player.ep?.id === id ? player : null
  const done = heard.some((h) => h.episodeId === id)
  const logged = p?.logged ? heard.find((h) => h.id === p.logged) : undefined
  const line = p && p.phase !== 'question' ? p.line : -1
  const cardLine = ep.transcript[Math.max(0, line)]
  const card = `#/card/new?${new URLSearchParams({ module: ep.moduleId, back: cardLine.text, source: `Listen: ${ep.title}` })}`
  return (
    <div className="episode">
      <PageHeader
        title={ep.title}
        back="listen"
        sub={
          <>
            {about(ep)}
            {done ? ' · heard' : ''} {ep.status === 'draft' && <span className="pill accent">Draft</span>}
          </>
        }
      />
      {p?.phase === 'question' ? (
        <div className="card question">
          <div className="eyebrow">Think about this first</div>
          <p>{ep.preQuestion}</p>
          <button className="btn primary block" onClick={play}>
            Start now
          </button>
        </div>
      ) : (
        <Controls ep={ep} p={p} />
      )}
      {p?.problem && (
        <div className="notice warn small" role="alert">
          {p.problem}
        </div>
      )}
      {p?.phase === 'done' && logged && <Stuck row={logged} />}
      {!recorded(ep) && canRead && p?.phase !== 'done' && <p className="tiny muted center">Read by your device’s own voices. Keep the screen on: locking it stops them.</p>}
      {recorded(ep) && <Offline ep={ep} />}
      {recorded(ep) && <p className="tiny muted center">Computer-made voices</p>}

      <div className="row between" style={{ marginTop: 20 }}>
        <div className="section-title" style={{ margin: 0 }}>
          Transcript
        </div>
        {line >= 0 && (
          <a className="btn small ghost" href={card}>
            <Icon name="plus" size={18} /> Card from this
          </a>
        )}
      </div>
      <Transcript ep={ep} line={line} follow={!!p?.playing} onPick={(i) => (p ? seekLine(i) : (start(ep), seekLine(i)))} />

      <details className="card draft-more">
        <summary>Three takeaways</summary>
        <ol>
          {ep.takeaways.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </details>
      <details className="card draft-more">
        <summary>Notes and sources</summary>
        {ep.showNotes && <p className="small">{ep.showNotes}</p>}
        <ul className="small">
          {ep.sources.map((s) => (
            <li key={s.title}>
              {s.url ? (
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.title}
                </a>
              ) : (
                s.title
              )}
            </li>
          ))}
        </ul>
      </details>
      {p && p.phase !== 'done' && (
        <button className="btn ghost block" onClick={() => void markListened()}>
          Mark as listened
        </button>
      )}
    </div>
  )
}

function Controls({ ep, p }: { ep: Episode; p: PlayerState | null }) {
  const length = episodeLength(ep)
  const chapter = chapterOf(ep, p?.line ?? 0)
  const at = p?.at ?? 0
  return (
    <div className="card controls">
      <div className="small muted center">
        {ep.chapters[chapter].title} <span className="tiny">({chapter + 1}/{ep.chapters.length})</span>
      </div>
      <div className="row main-controls">
        <button className="jump" aria-label="Back 15 seconds" disabled={!p} onClick={() => skip(-15)}>
          <Icon name="rewind" size={38} />
          <span>15</span>
        </button>
        <button className="round-btn big" aria-label={p?.playing ? 'Pause' : 'Play'} onClick={() => (p?.playing ? pause() : p ? play() : start(ep))}>
          <Icon name={p?.playing ? 'pause' : 'play'} size={34} />
        </button>
        <button className="jump" aria-label="Forward 30 seconds" disabled={!p} onClick={() => skip(30)}>
          <Icon name="forward" size={38} />
          <span>30</span>
        </button>
      </div>
      <input type="range" aria-label="Position" aria-valuetext={`${clock(at)} of ${clock(length)}`} min={0} max={Math.round(length)} step={1} value={Math.round(at)} disabled={!p} onChange={(e) => seek(Number(e.target.value))} />
      <div className="row between tiny muted times">
        <span>{clock(at)}</span>
        <span>−{clock(length - at)}</span>
      </div>
      <div className="row player-options">
        <label>
          Speed
          <select value={p?.rate ?? 1} disabled={!p} onChange={(e) => setRate(Number(e.target.value))}>
            {RATES.map((r) => (
              <option key={r} value={r}>
                {r}×
              </option>
            ))}
          </select>
        </label>
        <label>
          Sleep
          <select value={String(p?.sleep ?? '')} disabled={!p} onChange={(e) => setSleep(e.target.value === 'end' ? 'end' : e.target.value ? Number(e.target.value) : null)}>
            <option value="">Off</option>
            <option value="10">10 min</option>
            <option value="20">20 min</option>
            <option value="30">30 min</option>
            <option value="end">This episode</option>
          </select>
        </label>
        <label>
          Chapter
          <select value={chapter} disabled={!p} onChange={(e) => seekLine(ep.chapters[Number(e.target.value)].startLine)}>
            {ep.chapters.map((c, i) => (
              <option key={c.title} value={i}>
                {i + 1}. {c.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      {p && p.next.length > 0 && <p className="tiny muted center">Next: {p.next[0].title}</p>}
    </div>
  )
}

function Transcript({ ep, line, follow, onPick }: { ep: Episode; line: number; follow: boolean; onPick: (i: number) => void }) {
  const box = useRef<HTMLOListElement>(null)
  useEffect(() => {
    const el = box.current?.children[line] as HTMLElement | undefined
    const b = box.current
    if (!follow || !el || !b) return
    const top = el.offsetTop - b.clientHeight / 3
    // The next line glides into place; a jump goes straight there.
    b.scrollTo({ top, behavior: Math.abs(top - b.scrollTop) < b.clientHeight ? 'smooth' : 'instant' })
  }, [line, follow])
  return (
    <ol className="transcript card" ref={box} tabIndex={0} aria-label="Transcript">
      {ep.transcript.map((l, i) => {
        const chapter = ep.chapters.find((c) => c.startLine === i)
        return (
          <li key={i} className={i === line ? 'on' : ''} aria-current={i === line || undefined}>
            {chapter && <div className="eyebrow">{chapter.title}</div>}
            <button onClick={() => onPick(i)}>
              <b className={l.speaker === 'HOST' ? 'host' : 'expert'}>{l.speaker === 'HOST' ? 'Host' : 'Expert'}</b>
              {l.text}
            </button>
          </li>
        )
      })}
    </ol>
  )
}

function Offline({ ep }: { ep: Episode }) {
  const [saved, refresh] = useDownloads()
  const [share, setShare] = useState<number | null>(null)
  const [problem, setProblem] = useState('')
  const has = saved.urls.has(audioHref(ep))
  return (
    <div className="center" style={{ marginTop: 12 }}>
      <button
        className="btn small ghost"
        disabled={share !== null}
        onClick={async () => {
          setProblem('')
          if (has) await removeDownload(ep)
          else {
            setShare(0)
            await download(ep, setShare).catch(() => setProblem('The download failed. Check the connection and try again.'))
            setShare(null)
          }
          refresh()
        }}
      >
        <Icon name={has ? 'check' : 'download'} size={18} /> {share !== null ? `Downloading ${Math.round(share * 100)}%` : has ? 'Saved offline · remove' : 'Download for offline'}
      </button>
      {problem && <p className="small muted">{problem}</p>}
    </div>
  )
}
