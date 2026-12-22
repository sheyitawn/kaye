import type { Episode } from '../content/episodes'

/* Recordings saved for offline use. They live in their own cache, apart from the app's files. */
const CACHE = 'kaye-episodes'
const usable = typeof caches !== 'undefined'

export const audioHref = (ep: Episode) => new URL(import.meta.env.BASE_URL + ep.audioUrl, location.origin).href

export async function savedAudio(ep: Episode): Promise<Blob | null> {
  if (!usable || !ep.audioUrl) return null
  try {
    return (await (await (await caches.open(CACHE)).match(audioHref(ep)))?.blob()) ?? null
  } catch {
    return null
  }
}

/** Saves an episode, telling `onProgress` the share done. */
export async function download(ep: Episode, onProgress: (share: number) => void) {
  const res = await fetch(audioHref(ep))
  if (!res.ok || !res.body) throw new Error('The download failed.')
  const total = Number(res.headers.get('content-length')) || 0
  const parts: BlobPart[] = []
  let got = 0
  const reader = res.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    parts.push(value as BlobPart)
    got += value.length
    if (total) onProgress(Math.min(1, got / total))
  }
  const blob = new Blob(parts, { type: res.headers.get('content-type') ?? 'audio/mpeg' })
  await (await caches.open(CACHE)).put(audioHref(ep), new Response(blob, { headers: { 'content-type': blob.type, 'content-length': String(blob.size) } }))
}

export async function removeDownload(ep: Episode) {
  await (await caches.open(CACHE)).delete(audioHref(ep))
}
export async function removeAllDownloads() {
  if (usable) await caches.delete(CACHE)
}

/** What is saved, and how much room it takes. */
export async function downloads(): Promise<{ urls: Set<string>; bytes: number }> {
  if (!usable || !(await caches.has(CACHE))) return { urls: new Set(), bytes: 0 }
  const cache = await caches.open(CACHE)
  const urls = new Set<string>()
  let bytes = 0
  for (const req of await cache.keys()) {
    urls.add(req.url)
    bytes += Number((await cache.match(req))?.headers.get('content-length')) || 0
  }
  return { urls, bytes }
}
