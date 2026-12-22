import { chapterOf, episodeLength } from '../engine/listen'
import { href } from '../router'
import { Icon } from './Icon'
import { close, toggle, usePlayer } from './listen'

/** The episode that is on, docked above the tabs. */
export function MiniPlayer() {
  const p = usePlayer()
  if (!p.ep) return null
  return (
    <aside className="mini-player" aria-label="Now playing">
      <span className="mini-progress" style={{ width: `${(p.at / episodeLength(p.ep)) * 100}%` }} />
      <a className="grow" href={href('listen', p.ep.id)}>
        <strong>{p.ep.title}</strong>
        <span className="tiny muted">{p.phase === 'done' ? 'Finished. What stuck?' : p.phase === 'question' ? 'Think about this first…' : p.ep.chapters[chapterOf(p.ep, p.line)].title}</span>
      </a>
      <button className="icon-btn" aria-label={p.playing ? 'Pause' : 'Play'} onClick={toggle}>
        <Icon name={p.playing ? 'pause' : 'play'} size={26} />
      </button>
      <button className="icon-btn" aria-label="Close the player" onClick={close}>
        <Icon name="close" size={20} />
      </button>
    </aside>
  )
}
