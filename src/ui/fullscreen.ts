import { isStandalone, platform } from './install'

/*
 * Full screen hides Android's status and navigation bars, so the app reaches the bottom edge
 * (some phones paint the navigation bar white whatever the app asks). Browsers only allow it
 * from a tap, so the first tap after opening, or after leaving full screen, goes back in.
 */

let wanted = false

/** Full screen is possible here: Android, where the browser supports it. */
export function fullscreenAvailable(): boolean {
  return typeof document !== 'undefined' && platform() === 'android' && typeof document.documentElement.requestFullscreen === 'function'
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
