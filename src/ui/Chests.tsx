import { useLiveQuery } from 'dexie-react-hooks'
import { waitingChests } from '../db/goals'
import { dayKey, parseDay } from '../engine/dates'
import type { ChestTier } from '../engine/goals'
import { href } from '../router'
import { Icon } from './Icon'

/** "Your chest", or "Saturday’s chest" for one kept from an earlier day. */
export const chestName = (day: string): string =>
  day === dayKey() ? 'Your chest' : `${parseDay(day).toLocaleDateString(undefined, { weekday: 'long' })}’s chest`

/** The next chest you've earned and not opened, with a button to its own screen. */
export function ChestWaiting() {
  const waiting = useLiveQuery(() => waitingChests(), [])
  if (!waiting?.length) return null
  return (
    <section className="card chest-waiting" aria-label="Chest ready">
      <span className="chest-ico">
        <Icon name="chest" size={34} />
      </span>
      <div className="grow">
        <b>{waiting[0] === dayKey() ? 'Your chest is ready' : `${chestName(waiting[0])} is waiting`}</b>
        {waiting.length > 1 && <div className="small muted">{waiting.length - 1} more after this one</div>}
      </div>
      <a className="btn primary" href={href('open', waiting[0])}>
        Open
      </a>
    </section>
  )
}

/** The chest itself: a body, a lid that swings up and a lock, coloured by how good it is. */
export function ChestArt({ tier, light, open }: { tier: ChestTier; light: number; open: boolean }) {
  return (
    <svg className={`chest-art ${tier} ${open ? 'is-open' : ''}`} viewBox="0 0 240 210" aria-hidden style={{ ['--light' as string]: light }}>
      <defs>
        <linearGradient id="chest-beam" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="var(--glow)" stopOpacity="0.85" />
          <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="chest-inside" cx="0.5" cy="1" r="0.9">
          <stop offset="0" stopColor="#fff6d6" />
          <stop offset="0.45" stopColor="var(--glow)" />
          <stop offset="1" stopColor="#3a1d0b" />
        </radialGradient>
      </defs>
      <ellipse className="c-shadow" cx="120" cy="198" rx="92" ry="9" />
      <path className="c-beam" d="M46 96 L194 96 L262 -120 L-22 -120 Z" fill="url(#chest-beam)" />
      <g className="c-lid-open">
        <path d="M40 100 L48 44 Q50 34 62 34 H178 Q190 34 192 44 L200 100 Z" className="c-wood-dark" />
        <path d="M52 100 L58 52 Q59 46 66 46 H174 Q181 46 182 52 L188 100 Z" fill="url(#chest-inside)" />
        <path d="M44 44 Q46 26 64 26 H176 Q194 26 196 44 L195 50 H45 Z" className="c-metal" />
      </g>
      <g>
        <rect x="34" y="100" width="172" height="92" rx="13" className="c-wood" />
        <path d="M34 164 H206 V179 a13 13 0 0 1 -13 13 H47 a13 13 0 0 1 -13 -13 Z" className="c-wood-dark" />
        <path d="M58 134 H182 M58 163 H182" className="c-line" />
        <path d="M34 113 a13 13 0 0 1 13 -13 h11 v92 h-11 a13 13 0 0 1 -13 -13 Z M206 113 a13 13 0 0 0 -13 -13 h-11 v92 h11 a13 13 0 0 0 13 -13 Z" className="c-metal" />
        <path d="M46 118 v0 M46 174 v0 M194 118 v0 M194 174 v0" className="c-rivet" />
        <rect x="28" y="94" width="184" height="15" rx="7" className="c-metal-dark" />
      </g>
      <g className="c-lid">
        <path d="M32 98 V74 a48 48 0 0 1 48 -48 h80 a48 48 0 0 1 48 48 V98 Z" className="c-wood" />
        <path d="M58 62 H182" className="c-line" />
        <path d="M32 98 V74 a48 48 0 0 1 26 -43 V98 Z M208 98 V74 a48 48 0 0 0 -26 -43 V98 Z" className="c-metal" />
        <path d="M72 38 q10 -5 22 -5 h40" className="c-shine" />
        <rect x="28" y="84" width="184" height="15" rx="7" className="c-metal" />
      </g>
      <rect x="42" y="94" width="156" height="6" rx="3" className="c-seam" />
      <g className="c-lock">
        <rect x="102" y="78" width="36" height="42" rx="9" className="c-metal" />
        <rect x="107" y="83" width="26" height="32" rx="6" className="c-metal-dark" />
        <path d="M120 93 v0 M120 95 v9" className="c-key" />
      </g>
    </svg>
  )
}
