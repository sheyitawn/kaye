import { useRef, useState } from 'react'
import { DAILY_GOALS, DEFAULT_GOAL, REVIEW_XP } from '../engine/goals'
import { enterFullscreen, fullscreenAvailable, fullscreenDefault, setFullscreenWanted } from '../ui/fullscreen'
import { hapticsAvailable, setHapticsEnabled } from '../ui/haptics'
import { sendTestReminder, turnOffReminders, turnOnReminders } from '../ui/reminders'
import { play, setSoundEnabled } from '../ui/sound'
import { useLiveQuery } from 'dexie-react-hooks'
import { catalogEntries, content, isLive } from '../content'
import { getSettings, updateSettings } from '../db/actions'
import type { Settings } from '../db/db'
import { backupFileName, exportBackup, importBackup, parseBackup, resetAll } from '../db/backup'
import { NEW_CARDS_MAX, NEW_CARDS_MIN } from '../engine/difficulty'
import { PageHeader } from '../ui/common'
import { Icon } from '../ui/Icon'
import { href } from '../router'
import { SyncCard } from '../ui/Sync'
import { SYNC_ON } from '../db/sync'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function SettingsScreen() {
  const s = useLiveQuery(getSettings, [])
  const [msg, setMsg] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null)
  const [reminderNote, setReminderNote] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  if (!s) return null
  const set = (patch: Partial<Settings>) => void updateSettings(patch)
  const live = catalogEntries().filter((e) => isLive(e.id))

  return (
    <div>
      <PageHeader title="Settings" back="today" />
      <SyncCard />

      <div className="section-title">Memory</div>
      <div className="card stack">
        <label className="field">
          Target retention: {Math.round(s.desiredRetention * 100)}%
          <input
            type="range"
            min={0.8}
            max={0.95}
            step={0.01}
            value={s.desiredRetention}
            onChange={(e) => set({ desiredRetention: Number(e.target.value) })}
            aria-valuetext={`${Math.round(s.desiredRetention * 100)} percent`}
          />
        </label>
        <p className="small muted" style={{ margin: 0 }}>
          The share of cards you should still recall when they come due. 90% is the default; higher means more reviews.
        </p>
        <label className="field">
          New cards a day: {s.newPerDay}
          <input type="range" min={NEW_CARDS_MIN} max={NEW_CARDS_MAX} step={1} value={s.newPerDay} onChange={(e) => set({ newPerDay: Number(e.target.value) })} />
        </label>
        <p className="small muted" style={{ margin: 0 }}>
          Kàyé raises or lowers this each day from your rolling accuracy (target 80–90%).
        </p>
      </div>

      <div className="section-title">Days and Blocks</div>
      <div className="card stack">
        <div className="row" style={{ gap: 8 }}>
          <label className="field grow">
            Block (min)
            <input type="number" min={20} max={90} value={s.blockMinutes} onChange={(e) => set({ blockMinutes: Math.max(20, Math.min(90, Number(e.target.value) || 50)) })} />
          </label>
          <label className="field grow">
            Break (min)
            <input type="number" min={5} max={30} value={s.breakMinutes} onChange={(e) => set({ breakMinutes: Math.max(5, Math.min(30, Number(e.target.value) || 10)) })} />
          </label>
        </div>
        <div>
          <div className="small" style={{ fontWeight: 600, color: 'var(--ink-2)', marginBottom: 4 }}>
            Mode
          </div>
          <div className="segmented" role="group" aria-label="Mode">
            <button aria-pressed={s.mode === 'sprint'} onClick={() => set({ mode: 'sprint' })}>
              Sprint (full days)
            </button>
            <button aria-pressed={s.mode === 'work'} onClick={() => set({ mode: 'work' })}>
              Work (2-hour days)
            </button>
          </div>
        </div>
        <label className="field">
          Sprint ends (back to work)
          <input type="date" value={s.sprintEnd} onChange={(e) => e.target.value && set({ sprintEnd: e.target.value })} />
        </label>
        <label className="field">
          Weekly exam day
          <select value={s.examDay} onChange={(e) => set({ examDay: Number(e.target.value) })}>
            {DAYS.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="section-title">Modules</div>
      <div className="card stack">
        <ModulePicker label="Deep module (about 70–75% of Blocks)" value={s.deepModule} onChange={(v) => set({ deepModule: v })} />
        <ModulePicker label="Broad module (the rest)" value={s.broadModule} onChange={(v) => set({ broadModule: v })} />
        {live.length < 2 && <p className="small muted" style={{ margin: 0 }}>Only {content.modules.get(live[0]?.id ?? '')?.title ?? 'one module'} is live, so it fills both for now.</p>}
        <div className="setting-row">
          <span>
            Show draft modules
            <small className="muted setting-sub">Try lessons before they’re finished. Nothing is saved.</small>
          </span>
          <div className="segmented" role="group" aria-label="Show draft modules">
            {([true, false] as const).map((on) => (
              <button key={String(on)} aria-pressed={(s.showDrafts === true) === on} onClick={() => set({ showDrafts: on })}>
                {on ? 'On' : 'Off'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="section-title">Daily goal</div>
      <div className="card stack">
        <div className="segmented goal-picker" role="group" aria-label="Daily XP goal">
          {DAILY_GOALS.map((g) => (
            <button key={g.xp} aria-pressed={(s.dailyGoal ?? DEFAULT_GOAL) === g.xp} onClick={() => set({ dailyGoal: g.xp })}>
              <span>{g.label}</span>
              <small>{g.xp} XP</small>
            </button>
          ))}
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          A lesson is about 40–80 XP; each card reviewed is {REVIEW_XP}. The goal is the first of each day’s three quests.
        </p>
        <div className="setting-row">
          <span>
            Evening reminder
            <small className="muted setting-sub">If you haven’t studied by {(s.reminderHour ?? 19) % 12 || 12}{(s.reminderHour ?? 19) < 12 ? 'am' : 'pm'}</small>
          </span>
          <div className="segmented" role="group" aria-label="Evening reminder">
            {([true, false] as const).map((on) => (
              <button
                key={String(on)}
                aria-pressed={(s.reminders === true) === on}
                onClick={async () => {
                  setReminderNote(null)
                  if (!on) {
                    set({ reminders: false })
                    await turnOffReminders()
                    return
                  }
                  const r = await turnOnReminders()
                  if (r === 'on') {
                    set({ reminders: true })
                    await sendTestReminder()
                  } else
                    setReminderNote(
                      r === 'denied'
                        ? 'Notifications are blocked for Kàyé. Allow them in the app’s or browser’s site settings, then try again.'
                        : 'Reminders work in the installed app on Android (Chrome). This browser can’t wake Kàyé in the background.',
                    )
                }}
              >
                {on ? 'On' : 'Off'}
              </button>
            ))}
          </div>
        </div>
        {s.reminders && (
          <label className="setting-row" style={{ marginTop: 0 }}>
            <span>Remind me after</span>
            <select value={s.reminderHour ?? 19} onChange={(e) => set({ reminderHour: Number(e.target.value) })} style={{ flex: '0 0 168px' }}>
              {[16, 17, 18, 19, 20, 21, 22].map((h) => (
                <option key={h} value={h}>
                  {h % 12 || 12}:00 {h < 12 ? 'am' : 'pm'}
                </option>
              ))}
            </select>
          </label>
        )}
        {reminderNote && (
          <p className="small" style={{ margin: 0, color: 'var(--bad)' }}>
            {reminderNote}
          </p>
        )}
        {s.reminders && (
          <p className="small muted" style={{ margin: 0 }}>
            Android decides when Kàyé may check in the background, so the reminder can come a little late, or not at all on days the phone is saving battery.
          </p>
        )}
      </div>

      <div className="section-title">Appearance</div>
      <div className="card">
        <div className="segmented" role="group" aria-label="Theme">
          {(['system', 'light', 'dark'] as const).map((t) => (
            <button key={t} aria-pressed={s.theme === t} onClick={() => set({ theme: t })}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        <div className="setting-row">
          <span>Sounds</span>
          <div className="segmented" role="group" aria-label="Sounds">
            {([true, false] as const).map((on) => (
              <button
                key={String(on)}
                aria-pressed={(s.sound !== false) === on}
                onClick={() => {
                  set({ sound: on })
                  setSoundEnabled(on)
                  if (on) play('correct')
                }}
              >
                {on ? 'On' : 'Off'}
              </button>
            ))}
          </div>
        </div>
        {hapticsAvailable() && (
          <div className="setting-row">
            <span>
              Haptics
              <small className="muted setting-sub">Small vibrations; off when the phone is on silent</small>
            </span>
            <div className="segmented" role="group" aria-label="Haptics">
              {([true, false] as const).map((on) => (
                <button
                  key={String(on)}
                  aria-pressed={(s.haptics !== false) === on}
                  data-sound={on ? 'correct' : undefined}
                  onClick={() => {
                    set({ haptics: on })
                    setHapticsEnabled(on)
                  }}
                >
                  {on ? 'On' : 'Off'}
                </button>
              ))}
            </div>
          </div>
        )}
        {fullscreenAvailable() && (
          <div className="setting-row">
            <span>
              Full screen
              <small className="muted setting-sub">Hides the phone’s top and bottom bars</small>
            </span>
            <div className="segmented" role="group" aria-label="Full screen" data-fullscreen-switch>
              {([true, false] as const).map((on) => (
                <button
                  key={String(on)}
                  aria-pressed={(s.fullscreen ?? fullscreenDefault()) === on}
                  onClick={() => {
                    set({ fullscreen: on })
                    setFullscreenWanted(on)
                    if (on) enterFullscreen()
                  }}
                >
                  {on ? 'On' : 'Off'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="section-title">Your data</div>
      <div className="card stack">
        <p className="small muted" style={{ margin: 0 }}>
          {SYNC_ON
            ? 'A backup is a copy of everything as one file, for safekeeping. Importing one replaces this device’s progress (and your account’s, when signed in).'
            : 'Everything stays on this device. Export a backup now and then, and before switching phones.'}
        </p>
        <div className="row wrap">
          <button
            className="btn"
            onClick={async () => {
              const data = await exportBackup()
              const blob = new Blob([JSON.stringify(data)], { type: 'application/json' })
              const url = URL.createObjectURL(blob)
              const a = document.createElement('a')
              a.href = url
              a.download = backupFileName()
              a.click()
              URL.revokeObjectURL(url)
              setMsg({ tone: 'good', text: 'Backup downloaded.' })
            }}
          >
            <Icon name="download" size={18} /> Export backup
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={18} /> Import backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              try {
                const b = parseBackup(await f.text())
                if (!window.confirm(`Replace everything on this device with the backup from ${new Date(b.exportedAt).toLocaleString()}?`)) return
                const counts = await importBackup(b)
                setMsg({ tone: 'good', text: `Imported: ${counts.cardState ?? 0} cards, ${counts.reviewLog ?? 0} reviews, ${counts.lessonProgress ?? 0} lessons.` })
              } catch (err) {
                setMsg({ tone: 'bad', text: (err as Error).message })
              }
            }}
          />
        </div>
        {msg && (
          <div className={`notice ${msg.tone} small`} role="status">
            {msg.text}
          </div>
        )}
        <button
          className="btn danger"
          onClick={async () => {
            if (!window.confirm('Delete all progress, cards and notes on this device? This cannot be undone.')) return
            if (!window.confirm('Really delete everything? Export a backup first if you might want it.')) return
            await resetAll()
            setMsg({ tone: 'good', text: 'Everything was reset.' })
          }}
        >
          Reset everything
        </button>
      </div>
      <a className="btn ghost block" href={href('welcome', 'again')} style={{ marginTop: 16 }}>
        Show the intro again
      </a>
      <p className="tiny muted center" style={{ marginTop: 24 }}>
        Kàyé · Phase 1 · content plan starts {content.catalog.planStart}
      </p>
    </div>
  )
}

function ModulePicker({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="field">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {catalogEntries().map((e) => (
          <option key={e.id} value={e.id} disabled={!isLive(e.id)}>
            {e.order}. {e.title}
            {isLive(e.id) ? '' : ' (coming soon)'}
          </option>
        ))}
      </select>
    </label>
  )
}
