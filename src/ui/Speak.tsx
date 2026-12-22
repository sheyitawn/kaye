import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'

/* Speak an answer instead of typing it: the browser's speech recognition writes into the box. */

interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type RecognitionCtor = new () => Recognition

function recognitionCtor(): RecognitionCtor | undefined {
  if (typeof window === 'undefined') return undefined
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export const canSpeak = !!recognitionCtor()

/** Sets a text box's value so React's onChange sees it, for both controlled and plain boxes. */
function setValue(el: HTMLTextAreaElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

const joined = (a: string, b: string) => (!a ? b : !b ? a : /\s$/.test(a) ? a + b : `${a} ${b}`)

/**
 * Wraps a text box with a microphone button. Tap to talk; what you say is added to the end of
 * the box as you speak; tap again to stop. Hidden where the browser can't recognise speech.
 */
export function Speakable({ children, disabled }: { children: ReactNode; disabled?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null)
  const rec = useRef<Recognition | null>(null)
  const want = useRef(false)
  const [on, setOn] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const stop = () => {
    want.current = false
    rec.current?.stop()
    setOn(false)
  }

  useEffect(() => () => {
    want.current = false
    rec.current?.abort()
  }, [])
  useEffect(() => {
    if (disabled && want.current) stop()
  }, [disabled])

  const start = () => {
    const Ctor = recognitionCtor()
    const box = wrap.current?.querySelector('textarea')
    if (!Ctor || !box) return
    setError(null)
    const r = new Ctor()
    // Phones finish each phrase on their own; one phrase per session avoids repeated words there.
    const phone = /Android|iPhone|iPad/i.test(navigator.userAgent)
    r.lang = navigator.language || 'en-GB'
    r.continuous = !phone
    r.interimResults = true
    r.maxAlternatives = 1
    let base = box.value
    let said = ''
    r.onresult = (e) => {
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = e.results[i][0].transcript.trim()
        if (e.results[i].isFinal) said = joined(said, text)
        else interim = joined(interim, text)
      }
      setValue(box, joined(joined(base, said), interim))
    }
    r.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return
      want.current = false
      setOn(false)
      setError(
        e.error === 'not-allowed' || e.error === 'service-not-allowed'
          ? 'The microphone is blocked for Kàyé. Allow it in the browser’s site settings.'
          : e.error === 'network'
            ? 'Speaking needs an internet connection.'
            : 'Couldn’t hear that. Try again, or type it.',
      )
    }
    r.onend = () => {
      // Keep the finished words, drop half-heard ones, and keep listening until stopped.
      setValue(box, joined(base, said))
      if (!want.current) return setOn(false)
      base = box.value
      said = ''
      try {
        r.start()
      } catch {
        setOn(false)
      }
    }
    rec.current = r
    want.current = true
    setOn(true)
    try {
      r.start()
    } catch {
      want.current = false
      setOn(false)
    }
  }

  if (!canSpeak) return <>{children}</>
  return (
    <div className="speakable" ref={wrap}>
      {children}
      {!disabled && (
        <button
          type="button"
          className={`mic-btn ${on ? 'on' : ''}`}
          aria-pressed={on}
          aria-label={on ? 'Stop listening' : 'Speak your answer'}
          data-sound={on ? 'tap' : 'select'}
          onClick={() => (on ? stop() : start())}
        >
          <Icon name="mic" size={18} />
          <span>{on ? 'Listening… tap to stop' : 'Speak'}</span>
        </button>
      )}
      {error && (
        <p className="small" style={{ color: 'var(--bad)', margin: '6px 0 0' }}>
          {error}
        </p>
      )}
    </div>
  )
}
