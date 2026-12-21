import { useEffect, useState } from 'react'
import { useLiveQuery, useObservable } from 'dexie-react-hooks'
import type { DXCUserInteraction } from 'dexie-cloud-addon'
import { db } from '../db/db'
import { hasLocalProgress, signIn, signOut, SYNC_ON, syncNow, type FirstSync } from '../db/sync'
import { Icon } from './Icon'

/** Who's signed in to sync ('unauthorized' when nobody is); undefined with sync off. */
export const useSyncUserId: () => string | undefined = SYNC_ON
  ? () => useObservable(db.cloud.currentUser)?.userId
  : () => undefined

/** The Sync card at the top of Settings. */
export function SyncCard() {
  return SYNC_ON ? <SyncCardOn /> : null
}

/** Sign-in steps (email, code) and sign-out warnings, wherever they come up. */
export function SyncPrompt() {
  return SYNC_ON ? <SyncPromptOn /> : null
}

function SyncCardOn() {
  const user = useObservable(db.cloud.currentUser)
  const state = useObservable(db.cloud.syncState)
  const progress = useLiveQuery(hasLocalProgress, [])
  const [first, setFirst] = useState<FirstSync>('keep')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
    } catch (err) {
      const e = err as Error
      if (e.name !== 'AbortError' && !/cancelled/i.test(e.message)) setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  if (!user || user.isLoading) return null

  if (!user.isLoggedIn)
    return (
      <div className="card stack sync-card">
        <div className="row" style={{ gap: 12 }}>
          <span className="sync-ico">
            <Icon name="cloud" size={22} />
          </span>
          <div className="grow">
            <strong>Sync phone and laptop</strong>
            <div className="small muted">Sign in with the same email on each.</div>
          </div>
        </div>
        {progress && (
          <div className="stack" style={{ gap: 8 }}>
            <div className="small" style={{ fontWeight: 800 }}>
              Progress on this device
            </div>
            <div className="choice-grid two" role="group" aria-label="Progress on this device">
              <button className="choice" aria-pressed={first === 'keep'} onClick={() => setFirst('keep')}>
                <b>Add it</b>
                <span>To your account</span>
              </button>
              <button className="choice" aria-pressed={first === 'replace'} onClick={() => setFirst('replace')}>
                <b>Replace it</b>
                <span>With your account’s</span>
              </button>
            </div>
            <p className="tiny muted" style={{ margin: 0 }}>
              {first === 'keep'
                ? 'First device? Pick this. Where both have the same item, this device’s copy wins.'
                : 'This device’s progress is cleared and your account’s comes down instead.'}
            </p>
          </div>
        )}
        <button className="btn primary block" disabled={busy} onClick={() => void run(() => signIn(progress ? first : 'keep'))}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        {error && <div className="notice bad small">{error}</div>}
      </div>
    )

  const license = user.license
  const paused = state?.license === 'expired' || license?.status === 'expired' || license?.status === 'deactivated'
  return (
    <div className="card stack sync-card">
      <div className="row" style={{ gap: 12 }}>
        <span className="sync-ico on">
          <Icon name="cloud" size={22} />
        </span>
        <div className="grow" style={{ minWidth: 0 }}>
          <strong>Sync is on</strong>
          <div className="small muted ellipsis">{user.email ?? user.userId}</div>
        </div>
        <SyncPill phase={paused ? 'paused' : (state?.phase ?? 'initial')} />
      </div>
      {paused ? (
        <div className="notice warn small">
          Sync is paused: the free trial for this account ended. Your progress is safe on this device. Making this account a
          production user in Dexie Cloud (free for up to 3 people) turns it back on.
        </div>
      ) : (
        license?.type === 'eval' &&
        license.evalDaysLeft !== undefined && (
          <p className="tiny muted" style={{ margin: 0 }}>
            Trial account: {license.evalDaysLeft} days of sync left until it’s made a production user.
          </p>
        )
      )}
      {state?.phase === 'error' && state.error && <div className="notice bad small">{state.error.message}</div>}
      <div className="row wrap">
        <button className="btn small" disabled={busy} onClick={() => void run(syncNow)}>
          Sync now
        </button>
        <button
          className="btn small ghost"
          disabled={busy}
          onClick={() => {
            if (window.confirm('Sign out? This clears Kàyé on this device. Your progress stays in your account.')) void run(signOut)
          }}
        >
          Sign out
        </button>
      </div>
    </div>
  )
}

const PHASES: Record<string, { label: string; tone: string }> = {
  'in-sync': { label: 'Synced', tone: 'good' },
  pushing: { label: 'Syncing…', tone: '' },
  pulling: { label: 'Syncing…', tone: '' },
  'not-in-sync': { label: 'Waiting', tone: '' },
  initial: { label: 'Starting…', tone: '' },
  offline: { label: 'Offline', tone: 'accent' },
  error: { label: 'Error', tone: 'bad' },
  paused: { label: 'Paused', tone: 'accent' },
}

function SyncPill({ phase }: { phase: string }) {
  const p = PHASES[phase] ?? PHASES.initial
  return (
    <span className={`pill ${p.tone}`} role="status">
      {p.label}
    </span>
  )
}

/** Our wording for the add-on's prompts. */
function promptCopy(ui: DXCUserInteraction): { title: string; label?: string; hint?: string } {
  switch (ui.type) {
    case 'email':
      return { title: 'Sign in to sync', label: 'Email', hint: 'We’ll email you a code. No password.' }
    case 'otp':
      return { title: 'Check your email', label: 'Code' }
    case 'logout-confirmation':
      return { title: 'Sign out with unsynced changes?' }
    default:
      return { title: ui.title }
  }
}

function SyncPromptOn() {
  const ui = useObservable(db.cloud.userInteraction)
  const [values, setValues] = useState<Record<string, string>>({})
  useEffect(() => setValues({}), [ui])
  if (!ui) return null
  const copy = promptCopy(ui)
  const fields = Object.entries(ui.fields ?? {}) as [string, { type: string; label?: string; placeholder?: string }][]
  const submit = () => ui.onSubmit(values)
  return (
    <div className="dialog-sheet" onKeyDown={(e) => e.key === 'Escape' && ui.cancelLabel && ui.onCancel()}>
      <form
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sync-dialog-title"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <h2 id="sync-dialog-title">{copy.title}</h2>
        {ui.alerts?.map((a, i) => (
          <div key={i} className={`notice small ${a.type === 'error' ? 'bad' : a.type === 'warning' ? 'warn' : ''}`}>
            {formatAlert(a.message, a.messageParams)}
          </div>
        ))}
        {fields.map(([name, f], i) => (
          <label key={name} className="field">
            {copy.label ?? f.label ?? name}
            <input
              type={f.type === 'email' || name === 'email' ? 'email' : 'text'}
              inputMode={name === 'otp' ? 'numeric' : undefined}
              autoComplete={name === 'email' ? 'email' : name === 'otp' ? 'one-time-code' : 'off'}
              placeholder={name === 'email' ? 'you@example.com' : f.placeholder}
              value={values[name] ?? ''}
              onChange={(e) => setValues({ ...values, [name]: e.target.value })}
              autoFocus={i === 0}
              required
            />
          </label>
        ))}
        {copy.hint && <p className="tiny muted" style={{ margin: 0 }}>{copy.hint}</p>}
        <div className="row" style={{ gap: 8, justifyContent: 'flex-end' }}>
          {ui.cancelLabel && (
            <button type="button" className="btn ghost" onClick={() => ui.onCancel()}>
              {ui.cancelLabel}
            </button>
          )}
          <button type="submit" className="btn primary">
            {ui.type === 'email' ? 'Send code' : ui.type === 'otp' ? 'Sign in' : ui.submitLabel}
          </button>
        </div>
      </form>
    </div>
  )
}

/** Fills {param} placeholders in the add-on's messages. */
function formatAlert(message: string, params: Record<string, string> = {}): string {
  return message.replace(/\{(\w+)\}/g, (_, k: string) => params[k] ?? '')
}
