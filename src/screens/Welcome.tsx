import { useEffect, useState, type ReactNode } from 'react'
import { getSettings, updateSettings } from '../db/actions'
import { finishOnboarding } from '../db/onboarding'
import { signedIn, signIn, SYNC_ON } from '../db/sync'
import { go } from '../router'
import { Icon } from '../ui/Icon'
import { isStandalone, platform, useInstallPrompt } from '../ui/install'

type Step = 'hello' | 'how' | 'plan' | 'sync' | 'install' | 'ready' | 'returning'

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
/** Monday first, like the streak week. */
const WEEK = [1, 2, 3, 4, 5, 6, 0]
const BLOCKS = [
  { minutes: 25, label: 'Short' },
  { minutes: 50, label: 'Standard' },
  { minutes: 90, label: 'Deep' },
]

/**
 * The steps for this device: install only in the browser; sign-in only with sync, and only on a
 * first run (replaying from Settings, use the Sync card, which asks what to do with your progress).
 */
function stepsFor(replay: boolean): Step[] {
  const steps: Step[] = ['hello', 'how', 'plan']
  if (SYNC_ON && !signedIn() && !replay) steps.push('sync')
  if (!isStandalone()) steps.push('install')
  steps.push('ready')
  return steps
}

export function WelcomeScreen({ replay = false }: { replay?: boolean }) {
  const [steps] = useState(() => stepsFor(replay))
  const [step, setStep] = useState<Step>('hello')
  const [plan, setPlan] = useState<{ sprintEnd: string; examDay: number; blockMinutes: number } | null>(null)

  useEffect(() => {
    void getSettings().then((s) => setPlan({ sprintEnd: s.sprintEnd, examDay: s.examDay, blockMinutes: s.blockMinutes }))
  }, [])

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => setError(null), [step])
  const signInThen = async (first: 'keep' | 'replace', then: () => void) => {
    setBusy(true)
    setError(null)
    try {
      await signIn(first)
      then()
    } catch (err) {
      const e = err as Error
      if (e.name !== 'AbortError' && !/cancelled/i.test(e.message)) setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const index = steps.indexOf(step)
  const next = () => setStep(steps[Math.min(steps.length - 1, index + 1)])
  const prev = () => setStep(step === 'returning' ? 'hello' : steps[Math.max(0, index - 1)])
  const finish = async () => {
    await finishOnboarding()
    go('today')
  }

  const dots = step !== 'hello' && step !== 'returning' && (
    <div className="checkin-steps" aria-label={`Step ${index} of ${steps.length - 1}`}>
      {steps.slice(1).map((s, i) => (
        <i key={s} className={i < index ? 'on' : ''} />
      ))}
    </div>
  )

  return (
    <div className="welcome">
      <div className="welcome-top">
        {step !== 'hello' ? (
          <button className="icon-btn" aria-label="Back" onClick={prev}>
            <Icon name="back" />
          </button>
        ) : (
          <span />
        )}
        {dots || <span />}
        {step !== 'ready' && step !== 'returning' ? (
          <button className="link-btn" onClick={() => void finish()}>
            Skip
          </button>
        ) : (
          <span />
        )}
      </div>

      <div className="welcome-body" key={step}>
        {step === 'hello' && <Hello />}
        {step === 'how' && <How />}
        {step === 'plan' && plan && <Plan plan={plan} onChange={setPlan} />}
        {step === 'sync' && <SyncStep />}
        {step === 'install' && <InstallStep />}
        {step === 'ready' && <Ready />}
        {step === 'returning' && <Returning />}
        {error && <div className="notice bad small">{error}</div>}
      </div>

      <div className="welcome-actions">
        {step === 'hello' && (
          <>
            <button className="btn primary big block" onClick={next}>
              Get started
            </button>
            {SYNC_ON && !signedIn() && !replay && (
              <button className="btn ghost block" onClick={() => setStep('returning')}>
                I already use Kàyé
              </button>
            )}
          </>
        )}
        {(step === 'how' || step === 'install') && (
          <button className="btn primary big block" onClick={next}>
            {step === 'install' ? 'Next' : 'Got it'}
          </button>
        )}
        {step === 'plan' && (
          <button
            className="btn primary big block"
            disabled={!plan}
            onClick={async () => {
              if (plan) await updateSettings(plan)
              next()
            }}
          >
            Save
          </button>
        )}
        {step === 'sync' && (
          <>
            <button className="btn primary big block" disabled={busy} onClick={() => void signInThen('keep', next)}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
            <button className="btn ghost block" disabled={busy} onClick={next}>
              Not now
            </button>
          </>
        )}
        {step === 'returning' && (
          <button className="btn primary big block" disabled={busy} onClick={() => void signInThen('replace', () => go('today'))}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        )}
        {step === 'ready' && (
          <button className="btn primary big block" onClick={() => void finish()}>
            Start my first day
          </button>
        )}
      </div>
    </div>
  )
}

function Head({ icon, tone, title, sub }: { icon: string; tone: string; title: string; sub?: ReactNode }) {
  return (
    <div className="welcome-head">
      <span className={`welcome-icon k-${tone}`}>
        <Icon name={icon} size={34} />
      </span>
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </div>
  )
}

function Hello() {
  return (
    <div className="welcome-hello">
      <img className="welcome-logo" src={`${import.meta.env.BASE_URL}pwa-192.png`} alt="Kàyé" width={96} height={96} />
      <h1>Learn it once.</h1>
      <p>Remember it for years.</p>
    </div>
  )
}

const HOW = [
  { icon: 'today', tone: 'read', title: 'Check in each morning', sub: 'Say how much time you have. Kàyé plans the day.' },
  { icon: 'review', tone: 'review', title: 'Review comes first', sub: 'Quick recall, just before you’d forget.' },
  { icon: 'star', tone: 'learn', title: 'Then learn', sub: '5–15 minute lessons that quiz you as you go.' },
  { icon: 'flame', tone: 'practice', title: 'Keep your streak', sub: 'Every 7 days in a row earns a streak freeze.' },
]

function How() {
  return (
    <>
      <div className="welcome-head">
        <h1>How it works</h1>
      </div>
      <ul className="welcome-list">
        {HOW.map((h) => (
          <li key={h.title}>
            <span className={`kind-badge k-${h.tone}`}>
              <Icon name={h.icon} size={22} />
            </span>
            <div>
              <strong>{h.title}</strong>
              <span>{h.sub}</span>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

function Plan({
  plan,
  onChange,
}: {
  plan: { sprintEnd: string; examDay: number; blockMinutes: number }
  onChange: (p: { sprintEnd: string; examDay: number; blockMinutes: number }) => void
}) {
  return (
    <>
      <Head icon="clock" tone="learn" title="Your plan" sub="You can change these in Settings." />
      <div className="stack">
        <label className="field">
          Back to work on
          <input type="date" value={plan.sprintEnd} onChange={(e) => e.target.value && onChange({ ...plan, sprintEnd: e.target.value })} />
        </label>
        <p className="tiny muted" style={{ margin: 0 }}>
          Full study days until then, about 2 hours a day after.
        </p>
        <div>
          <div className="field-label">Block length</div>
          <div className="choice-grid three" role="group" aria-label="Block length">
            {BLOCKS.map((b) => (
              <button key={b.minutes} className="choice" aria-pressed={plan.blockMinutes === b.minutes} onClick={() => onChange({ ...plan, blockMinutes: b.minutes })}>
                <b>{b.minutes} min</b>
                <span>{b.label}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="field-label">Weekly exam day</div>
          <div className="day-picker" role="group" aria-label="Weekly exam day">
            {WEEK.map((d) => (
              <button key={d} aria-pressed={plan.examDay === d} aria-label={DAY_NAMES[d]} onClick={() => onChange({ ...plan, examDay: d })}>
                {DAY_LETTERS[d]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

function SyncStep() {
  return (
    <>
      <Head icon="cloud" tone="review" title="Phone and laptop?" sub="Sign in to keep them in step. No password: we email you a code." />
      <p className="tiny muted center" style={{ margin: 0 }}>
        You can sign in any time from Settings.
      </p>
    </>
  )
}

function InstallStep() {
  const install = useInstallPrompt()
  const [done, setDone] = useState(false)
  const p = platform()
  if (done)
    return <Head icon="check" tone="review" title="Installed" sub="Open Kàyé from your home screen from now on." />
  return (
    <>
      <Head icon="download" tone="quick" title="Add to your home screen" sub="It opens full screen and works offline." />
      {install ? (
        <button className="btn blue block" onClick={async () => setDone(await install())}>
          Install Kàyé
        </button>
      ) : (
        <ol className="install-steps">
          {p === 'ios' && (
            <>
              <li>
                Tap <strong>Share</strong> <Icon name="upload" size={16} /> in Safari.
              </li>
              <li>
                Choose <strong>Add to Home Screen</strong>.
              </li>
            </>
          )}
          {p === 'android' && (
            <>
              <li>
                Open the browser’s <strong>⋮</strong> menu.
              </li>
              <li>
                Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
              </li>
            </>
          )}
          {p === 'desktop' && (
            <li>
              In Chrome or Edge, click the <strong>install</strong> icon at the end of the address bar.
            </li>
          )}
        </ol>
      )}
    </>
  )
}

function Ready() {
  return (
    <div className="welcome-ready">
      <span className="welcome-icon big k-practice">
        <Icon name="flame" size={56} />
      </span>
      <h1>You’re set</h1>
      <p>Every day starts on Today with a quick check-in.</p>
    </div>
  )
}

function Returning() {
  return <Head icon="cloud" tone="review" title="Welcome back" sub="Sign in with the email you use on your other device. Your progress comes down to this one." />
}
