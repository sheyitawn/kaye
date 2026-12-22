import { useEffect, useRef, useState, type ReactNode } from 'react'
import { writeReminderState } from './ui/reminders'
import { setHapticsEnabled } from './ui/haptics'
import { fullscreenDefault, setFullscreenWanted } from './ui/fullscreen'
import { GoalChip, GoalWatcher } from './ui/Quests'
import { currentStreak } from './db/goals'
import { setSoundEnabled } from './ui/sound'
import { useLiveQuery } from 'dexie-react-hooks'
import { content, loadModules } from './content'
import { DraftScreen } from './screens/Draft'
import { EpisodeScreen, ListenScreen } from './screens/Listen'
import { MiniPlayer } from './ui/MiniPlayer'
import { pause, usePlayer } from './ui/listen'
import { dayStatus, getSettings } from './db/actions'
import { type StreakInfo } from './engine/streak'
import { celebrate, Celebrations } from './ui/celebrate'
import { go, href, parseHash, useRoute, type Route } from './router'
import { Icon } from './ui/Icon'
import { SyncPrompt, useSyncUserId } from './ui/Sync'
import { Empty } from './ui/common'
import { formatClock, useBlockTimer } from './ui/timer'
import { TodayScreen, TomorrowNewScreen } from './screens/Today'
import { CloseDayScreen } from './screens/CloseDay'
import { ModuleScreen, ModulesScreen, PathScreen } from './screens/Path'
import { StreakScreen } from './screens/Streak'
import { OpenChestScreen } from './screens/OpenChest'
import { LessonScreen } from './screens/Lesson'
import { ExamScreen, QuickScreen } from './screens/Sessions'
import { BrainDump, CardsSession, ErrorsSession, NewCardScreen, ReviewScreen, TomorrowSession } from './screens/Review'
import { ChunkScreen, ReadScreen } from './screens/Read'
import { NotebookScreen } from './screens/Notebook'
import { ProgressScreen } from './screens/Progress'
import { LibraryScreen } from './screens/Library'
import { SettingsScreen } from './screens/Settings'
import { WelcomeScreen } from './screens/Welcome'
import { needsOnboarding } from './db/onboarding'
import { ModuleMapScreen, TeachBackScreen } from './screens/Capstone'

/** Screens that take over the page: no tab bar while you work. */
function isFocus(r: Route): boolean {
  return ['lesson', 'quick', 'exam', 'recall', 'welcome', 'open'].includes(r.name) || (r.name === 'review' && r.params.length > 0 && r.params[0] !== '')
}

function screen(r: Route): ReactNode {
  const [a, b] = r.params
  switch (r.name) {
    case 'today':
      return <TodayScreen />
    case 'path':
      return <PathScreen moduleId={a} />
    case 'module':
      return <ModuleScreen id={a} />
    case 'draft':
      return <DraftScreen id={a ?? ''} />
    case 'modules':
      return <ModulesScreen />
    case 'listen':
      return a ? <EpisodeScreen key={a} id={a} /> : <ListenScreen />
    case 'streak':
      return <StreakScreen />
    case 'lesson':
      return <LessonScreen key={a} id={a} />
    case 'quick':
      return <QuickScreen minutes={Number(a) || 10} moduleId={b || undefined} />
    case 'exam':
      return a === 'weekly' || a === 'monthly' ? <ExamScreen key={a} kind={a} /> : <ExamScreen key={b} kind="module" moduleId={b} />
    case 'review':
      if (a === 'cards') return <CardsSession />
      if (a === 'errors') return <ErrorsSession />
      if (a === 'tomorrow') return <TomorrowSession />
      if (a === 'dump') return <BrainDump />
      return <ReviewScreen />
    case 'recall':
      return <BrainDump evening />
    case 'card':
      return <NewCardScreen />
    case 'tomorrow':
      return <TomorrowNewScreen />
    case 'close':
      return <CloseDayScreen />
    case 'map': {
      const rb = r.query.get('rebuild')
      return <ModuleMapScreen key={`${a}-${rb}`} moduleId={a} rebuild={rb === null ? undefined : Number(rb)} />
    }
    case 'teach':
      return <TeachBackScreen capId={a} />
    case 'read':
      return <ReadScreen moduleId={a} />
    case 'chunk':
      return <ChunkScreen key={a} chunkId={a} />
    case 'notebook':
      return <NotebookScreen tab={a} />
    case 'progress':
      return <ProgressScreen />
    case 'library':
      return <LibraryScreen />
    case 'open':
      return <OpenChestScreen key={a} day={a ?? ''} />
    case 'settings':
      return <SettingsScreen />
    case 'welcome':
      return <WelcomeScreen replay={a === 'again'} />
    default:
      return <Empty>Page not found.</Empty>
  }
}

const TABS = [
  { name: 'today', label: 'Today', icon: 'today', match: ['today', 'tomorrow', 'close', 'streak'] },
  { name: 'path', label: 'Path', icon: 'path', match: ['path', 'module', 'modules', 'map', 'teach', 'draft'] },
  { name: 'review', label: 'Review', icon: 'review', match: ['review', 'card'] },
  { name: 'read', label: 'Read', icon: 'read', match: ['read', 'chunk'] },
  { name: 'notebook', label: 'Notebook', icon: 'notebook', match: ['notebook'] },
]

export function App() {
  const route = useRoute()
  const settings = useLiveQuery(getSettings, [])
  const due = useLiveQuery(async () => {
    const s = await dayStatus()
    return s.dueCards + s.freshCards + s.dueErrors + s.dueTomorrow + s.dueLessons + s.dueMaps
  }, [])
  const [menu, setMenu] = useState(false)
  const focus = isFocus(route)
  // First run on this device: the intro comes before anything else.
  const syncUser = useSyncUserId()
  const firstRun = useLiveQuery(needsOnboarding, [syncUser])
  const holding = firstRun === undefined || (firstRun && route.name !== 'welcome')
  useEffect(() => {
    if (firstRun && route.name !== 'welcome') go('welcome')
  }, [firstRun, route.name])

  useEffect(() => {
    const t = settings?.theme ?? 'system'
    if (t === 'system') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = t
    const meta = document.querySelector('meta[name="theme-color"]')
    const dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    meta?.setAttribute('content', dark ? '#17161c' : '#ffffff')
  }, [settings?.theme])

  useEffect(() => setSoundEnabled(settings?.sound !== false), [settings?.sound])
  useEffect(() => {
    if (settings?.flame) document.documentElement.dataset.flame = settings.flame
    else delete document.documentElement.dataset.flame
  }, [settings?.flame])
  useEffect(() => setHapticsEnabled(settings?.haptics !== false), [settings?.haptics])
  useEffect(() => setFullscreenWanted(settings?.fullscreen ?? fullscreenDefault()), [settings?.fullscreen])

  useEffect(() => setMenu(false), [route])

  // Drafts are only fetched once they're asked for; the screen is redrawn when they arrive.
  const [pieces, setPieces] = useState(0)
  useEffect(() => {
    if (settings?.showDrafts) void loadModules(true).then((added) => added && setPieces((n) => n + 1))
  }, [settings?.showDrafts])

  // A lesson needs your attention, and the player's buttons are out of reach there.
  const listening = usePlayer().ep
  useEffect(() => {
    if (focus) pause()
  }, [focus])
  const mini = !focus && !!listening && !(route.name === 'listen' && route.params[0] === listening.id)

  if (holding) return null

  return (
    <div className={`app ${mini ? 'has-mini' : ''}`}>
      {!focus && (
        <header className="topbar">
          <a className="brand" href={href('today')} aria-label="Kàyé, Today">
            Kàyé
          </a>
          <div className="spacer" />
          <TimerPill />
          <GoalChip />
          <StreakChips />
          <button className="icon-btn" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(true)}>
            <Icon name="menu" />
          </button>
        </header>
      )}
      {content.errors.length > 0 && (
        <div className="notice bad" role="alert" style={{ margin: 12 }}>
          <strong>Some content didn’t load.</strong>
          {content.errors.map((e) => (
            <div key={e.file} className="small">
              {e.file}: {e.messages.slice(0, 3).join('; ')}
              {e.messages.length > 3 ? ` (+${e.messages.length - 3} more)` : ''}
            </div>
          ))}
        </div>
      )}
      <main className={focus ? 'focus' : ''} id="main">
        <div className="page" key={`${route.name}/${route.params.join('/')}/${pieces}`}>
          {screen(route)}
        </div>
      </main>
      {!focus && (
        <nav className="tabbar" aria-label="Main">
          <a className="brand side-brand" href={href('today')} aria-hidden tabIndex={-1}>
            Kàyé
          </a>
          {TABS.map((t) => (
            <a key={t.name} href={href(t.name)} aria-current={t.match.includes(route.name) ? 'page' : undefined}>
              <span className="tab-ico">
                <Icon name={t.icon} size={24} />
              </span>
              {t.label}
              {t.name === 'review' && !!due && (
                <span className="badge" aria-label={`${due} due`}>
                  {due > 99 ? '99+' : due}
                </span>
              )}
            </a>
          ))}
        </nav>
      )}
      {mini && <MiniPlayer />}
      <StreakWatcher />
      <GoalWatcher />
      <ReminderNote />
      {/* A chest puts on its own show; no pop-ups over it. */}
      {route.name !== 'open' && <Celebrations />}
      <SyncPrompt />
      {menu && (
        <div className="menu-sheet" onClick={() => setMenu(false)} onKeyDown={(e) => e.key === 'Escape' && setMenu(false)}>
          <nav className="menu-panel" aria-label="More" onClick={(e) => e.stopPropagation()}>
            <div className="row between" style={{ marginBottom: 8 }}>
              <span className="brand">Kàyé</span>
              <button className="icon-btn" aria-label="Close menu" onClick={() => setMenu(false)} autoFocus>
                <Icon name="close" />
              </button>
            </div>
            <a href={href('modules')}>
              <Icon name="grid" /> All modules
            </a>
            <a href={href('listen')}>
              <Icon name="headphones" /> Listen
            </a>
            <a href={href('streak')}>
              <Icon name="flame" /> Streak
            </a>
            <a href={href('progress')}>
              <Icon name="chart" /> Progress
            </a>
            <a href={href('library')}>
              <Icon name="library" /> Library
            </a>
            <a href={href('quick', 10)}>
              <Icon name="bolt" /> Quick session
            </a>
            <a href={href('card', 'new')}>
              <Icon name="plus" /> Add a card
            </a>
            <a href={href('notebook', 'errors')}>
              <Icon name="warning" /> Error Log
            </a>
            <a href={href('settings')}>
              <Icon name="settings" /> Settings & sync
            </a>
          </nav>
        </div>
      )}
    </div>
  )
}

function TimerPill() {
  const t = useBlockTimer()
  if (t.phase === 'idle') return null
  return (
    <a className={`timer-pill ${t.phase === 'break' ? 'break' : ''}`} href={href('today')} aria-label={`${t.phase === 'break' ? 'Break' : `Block ${t.block}`}: ${formatClock(t.left)} left`}>
      <Icon name={t.phase === 'break' ? 'clock' : t.pausedLeft !== null ? 'pause' : 'play'} size={14} />
      {formatClock(t.left)}
    </a>
  )
}

function useStreak(): StreakInfo | undefined {
  return useLiveQuery(() => currentStreak(), [])
}

function StreakChips() {
  const s = useStreak()
  if (!s) return null
  return (
    <>
      <a className={`stat-chip streak ${s.todayDone ? 'on' : 'off'}`} href={href('streak')} aria-label={`${s.current} day streak${s.todayDone ? '' : ', not yet extended today'}`}>
        <Icon name="flame" size={22} />
        {s.current}
      </a>
      <a className="stat-chip freeze" href={href('streak')} aria-label={`${s.freezes} streak freeze${s.freezes === 1 ? '' : 's'}`}>
        <Icon name="snowflake" size={20} />
        {s.freezes}
      </a>
    </>
  )
}

/** Keeps the evening reminder's note (streak, last study day) current for the service worker. */
function ReminderNote() {
  const s = useStreak()
  const settings = useLiveQuery(getSettings, [])
  useEffect(() => {
    if (!s || !settings) return
    void writeReminderState({ on: settings.reminders === true, hour: settings.reminderHour ?? 19, lastActive: s.lastActive, streak: s.current, freezes: s.freezes })
  }, [s, settings])
  return null
}

/** Cheers when today's study extends the streak, or a freeze is earned, while the app is open. */
function StreakWatcher() {
  const s = useStreak()
  const prev = useRef<StreakInfo | undefined>(undefined)
  useEffect(() => {
    const p = prev.current
    prev.current = s
    if (!s || !p) return
    if (!p.todayDone && s.todayDone)
      celebrate({ title: `${s.current} day streak!`, sub: s.current === 1 ? 'Day one. Come back tomorrow.' : 'Come back tomorrow to keep it going.', icon: 'flame', color: 'var(--flame)', sound: 'streak' })
    // A freeze from a chest has just been shown on the chest's own screen.
    if (s.freezes > p.freezes && parseHash(window.location.hash).name !== 'open') setTimeout(() => celebrate({ title: 'Streak freeze earned', sub: 'It covers a day you miss.', icon: 'snowflake', color: 'var(--blue)', sound: 'quest' }), 1600)
  }, [s])
  return null
}
