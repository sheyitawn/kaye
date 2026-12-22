import { useEffect, useState } from 'react'

/** Hash routes keep the PWA working offline and from any static host. */
export interface Route {
  name: string
  params: string[]
  query: URLSearchParams
}

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#\/?/, '')
  const [path, qs = ''] = raw.split('?')
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent)
  return { name: parts[0] ?? 'today', params: parts.slice(1), query: new URLSearchParams(qs) }
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash))
  useEffect(() => {
    const on = () => {
      setRoute(parseHash(window.location.hash))
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export function href(...parts: (string | number)[]): string {
  return '#/' + parts.map((p) => encodeURIComponent(String(p))).join('/')
}

export function go(...parts: (string | number)[]) {
  window.location.hash = href(...parts).slice(1)
}

export function back(fallback = 'today') {
  if (window.history.length > 1) window.history.back()
  else go(...fallback.split('/'))
}
