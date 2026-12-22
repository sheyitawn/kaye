import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { updateSettings } from '../db/actions'
import { chestToOpen, openChest, waitingChests } from '../db/goals'
import type { ChestRow } from '../db/db'
import { flameName, type ChestTier, type Prize } from '../engine/goals'
import { href } from '../router'
import { Confetti } from '../ui/celebrate'
import { ChestArt, chestName } from '../ui/Chests'
import { Icon } from '../ui/Icon'
import { CountUp } from '../ui/Quests'
import { play } from '../ui/sound'

/** Taps to break it open. */
const TAPS = 4
const HINTS = ['Tap to open', 'Again!', 'It’s giving way…', 'One more!']
const LEVEL: Record<ChestTier, number> = { wood: 0, silver: 1, gold: 2 }

/** Closed and taking taps, straining, burst open, prize out, all shown. */
type Phase = 'closed' | 'strain' | 'open' | 'extra' | 'done'

/** Silver shows on the second tap and gold on the third, so every chest starts out plain. */
function looksLike(tier: ChestTier, hits: number): ChestTier {
  if (tier === 'gold' && hits >= 3) return 'gold'
  return tier !== 'wood' && hits >= 2 ? 'silver' : 'wood'
}

interface Fly {
  id: number
  kind: 'spark' | 'coin'
  style: CSSProperties
}

/** Bits flying out of the chest: sparks for a knock, coins for the burst. */
function fling(kind: Fly['kind'], count: number, reach: number, id: number): Fly[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = kind === 'coin' ? -Math.PI * (0.12 + 0.76 * Math.random()) : Math.random() * Math.PI * 2
    const far = reach * (0.55 + Math.random() * 0.6)
    return {
      id: id + i,
      kind,
      style: {
        ['--dx' as string]: `${Math.cos(angle) * far}px`,
        ['--dy' as string]: `${Math.sin(angle) * far}px`,
        ['--spin' as string]: `${Math.round(Math.random() * 900 - 450)}deg`,
        ['--dur' as string]: `${kind === 'coin' ? 1.1 + Math.random() * 0.7 : 0.45 + Math.random() * 0.25}s`,
      },
    }
  })
}

function Extra({ row }: { row: ChestRow }) {
  const [icon, title, sub] =
    row.extra === 'freeze'
      ? ['snowflake', 'Streak freeze', 'A rare one. It covers a day you miss.']
      : row.extra === 'double'
        ? ['bolt', 'Double XP tomorrow', 'Everything you earn counts twice, all day.']
        : ['flame', `${flameName(row.flame)} flame`, 'A new colour for your streak.']
  return (
    <div className={`prize-card ${row.extra}`} data-flame={row.flame}>
      <span className="prize-ico">
        <Icon name={icon} size={40} />
      </span>
      <div>
        <b>{title}</b>
        <span>{sub}</span>
      </div>
    </div>
  )
}

/** A chest, full screen: tap it open, and out comes what it holds. Used once, then gone. */
export function OpenChestScreen({ day }: { day: string }) {
  const [prize, setPrize] = useState<Prize | null | undefined>(undefined)
  const [hits, setHits] = useState(0)
  const [phase, setPhase] = useState<Phase>('closed')
  const [row, setRow] = useState<ChestRow | null>(null)
  const [next, setNext] = useState<string | null>(null)
  const [flies, setFlies] = useState<Fly[]>([])
  const chest = useRef<HTMLButtonElement>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const flyId = useRef(0)
  const after = (ms: number, fn: () => void) => void timers.current.push(setTimeout(fn, ms))

  useEffect(() => {
    let live = true
    void chestToOpen(day).then((c) => live && setPrize(c.prize))
    return () => {
      live = false
      timers.current.forEach(clearTimeout)
    }
  }, [day])

  const leave = () => window.location.replace(next ? href('open', next) : href('today'))

  if (prize === undefined) return null
  if (prize === null)
    return (
      <div className="chest-stage wood">
        <h1>No chest here</h1>
        <p className="chest-hint">Finish all three daily quests to earn one.</p>
        <div className="chest-foot">
          <a className="btn primary block big" href={href('today')}>
            Back to Today
          </a>
        </div>
      </div>
    )

  const tier = looksLike(prize.tier, hits)
  const opened = phase === 'open' || phase === 'extra' || phase === 'done'
  const card = row?.extra === 'flame' || row?.extra === 'double' || row?.extra === 'freeze'

  const throwBits = (kind: Fly['kind'], count: number, reach: number) => {
    setFlies((xs) => [...xs.slice(-24), ...fling(kind, count, reach, flyId.current)])
    flyId.current += count
  }

  const burst = async () => {
    setPhase('strain')
    play('strain')
    // Saved before the show, so leaving halfway loses nothing.
    const [got] = await Promise.all([openChest(day), new Promise((r) => after(620, () => r(null)))])
    if (!got) return setPrize(null)
    const more = (await waitingChests())[0]
    setNext(more ?? null)
    setRow(got)
    setPhase('open')
    const level = LEVEL[prize.tier]
    play('chest', { level })
    throwBits('coin', 16 + level * 8, 210)
    const special = got.extra && got.extra !== 'jackpot'
    if (special)
      after(1900, () => {
        setPhase('extra')
        play('prize', { level: got.extra === 'freeze' ? 2 : 1 })
      })
    after(special ? 2900 : 1900, () => setPhase('done'))
  }

  const tap = () => {
    if (phase !== 'closed') return
    const n = hits + 1
    setHits(n)
    throwBits('spark', 6 + n * 2, 120)
    if (n >= TAPS) return void burst()
    const better = looksLike(prize.tier, n) !== tier
    play('knock', { level: n })
    if (better) after(90, () => play('upgrade', { level: n - 1 }))
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const lean = (n % 2 ? 1 : -1) * (3 + n * 2)
      chest.current?.animate(
        [
          { transform: 'scale(1) rotate(0)' },
          { transform: `scale(${1.04 + n * 0.02}, ${0.9 - n * 0.02}) rotate(${lean}deg)`, offset: 0.18 },
          { transform: `scale(0.96, ${1.06 + n * 0.02}) rotate(${-lean}deg) translateY(${-6 - n * 3}px)`, offset: 0.45 },
          { transform: `scale(1.02, 0.98) rotate(${lean / 2}deg)`, offset: 0.72 },
          { transform: 'scale(1) rotate(0)' },
        ],
        { duration: 340, easing: 'ease-out' },
      )
    }
  }

  return (
    <div className={`chest-stage ${tier} ${phase}`}>
      {opened && <div className="chest-flash" aria-hidden />}
      {opened && LEVEL[prize.tier] > 0 && <Confetti />}
      {!opened && (
        <a className="icon-btn chest-close" href={href('today')} aria-label="Open it later">
          <Icon name="close" />
        </a>
      )}

      <div className="chest-prizes" role="status">
        {opened && row ? (
          <>
            <div className="prize-xp">
              {row.extra === 'jackpot' && <small>Jackpot!</small>}
              <b>
                <CountUp to={row.xp} prefix="+" />
              </b>
              <span>XP</span>
            </div>
            {card && (phase === 'extra' || phase === 'done') && <Extra row={row} />}
          </>
        ) : (
          <h1>{chestName(day)}</h1>
        )}
      </div>

      <div className="chest-spot">
        <div className="chest-rays" aria-hidden />
        <button
          ref={chest}
          className={`chest-tap ${hits === 0 ? 'idle' : ''}`}
          onClick={tap}
          disabled={phase !== 'closed'}
          aria-label={`Tap the chest to open it, ${TAPS - hits} to go`}
          data-sound="none"
        >
          <span key={tier} className={hits > 0 && phase === 'closed' ? 'chest-turn' : undefined}>
            <ChestArt tier={tier} light={hits / TAPS} open={opened} />
          </span>
        </button>
        <div className="chest-flies" aria-hidden>
          {flies.map((f) => (
            <i key={f.id} className={f.kind} style={f.style} />
          ))}
        </div>
      </div>

      <div className="chest-foot">
        {!opened && (
          <>
            <p className="chest-hint" key={hits}>
              {HINTS[Math.min(hits, TAPS - 1)]}
            </p>
            <div className="chest-pips" aria-hidden>
              {Array.from({ length: TAPS }, (_, i) => (
                <i key={i} className={i < hits ? 'on' : ''} />
              ))}
            </div>
          </>
        )}
        {phase === 'done' && row && (
          <div className="chest-actions">
            {row.extra === 'flame' ? (
              <>
                <button className="btn primary block big" onClick={() => void updateSettings({ flame: row.flame }).then(leave)}>
                  Use this flame
                </button>
                <button className="btn ghost block" onClick={leave}>
                  {next ? 'Not now, open the next chest' : 'Not now'}
                </button>
              </>
            ) : (
              <button className="btn primary block big" onClick={leave}>
                {next ? 'Open the next chest' : 'Collect'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
