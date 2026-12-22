import { isStandalone, platform } from './install'

/*
 * Full screen hides Android's status and navigation bars, so the app reaches the bottom edge
 * (some phones paint the navigation bar white whatever the app asks).
 *
 * The manifest asks for it, so a newly installed app simply opens that way. Copies installed
 * before that open with the bars showing; for those the page asks for full screen on the first
 * tap, which works but makes the browser show its "how to exit" message each time.
 */

/** Opened in full screen by the install itself: nothing to ask for, and no message. */
const openedFullscreen =
  typeof window !== 'undefined' && typeof document !== 'undefined' && !document.fullscreenElement && !!window.matchMedia?.('(display-mode: fullscreen)').matches

let wanted = false

/** Whether the page has to ask for full screen itself: an older install (or a tab) on Android. */
export function fullscreenAvailable(): boolean {
  return (
    typeof document !== 'undefined' && !openedFullscreen && platform() === 'android' && typeof document.documentElement.requestFullscreen === 'function'
  )
}

/** On by default in the installed app on Android, unless turned off in Settings. */
export function fullscreenDefault(): boolean {
  return fullscreenAvailable() && isStandalone()
}

export function enterFullscreen() {
  if (!wanted || !fullscreenAvailable() || document.fullscreenElement) return
  document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {})
}

export function setFullscreenWanted(on: boolean) {
  wanted = on
  if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {})
}

if (typeof document !== 'undefined')
  document.addEventListener(
    'click',
    (e) => {
      // The Full screen switch itself decides; a tap on Off mustn't go back in first.
      if ((e.target as Element | null)?.closest?.('[data-fullscreen-switch]')) return
      enterFullscreen()
    },
    true,
  )
