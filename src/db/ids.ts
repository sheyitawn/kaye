/**
 * Row IDs for log tables (reviews, step results, errors, Blocks, exams, tomorrow questions).
 *
 * Sync needs IDs that are unique across devices, so these replace the old auto-numbered keys.
 * They start with the time in hex, so they still sort in the order rows were made:
 * 12 hex digits of epoch ms, 4 of a sequence number, then 16 random.
 */

let lastMs = 0
let seq = 0

function randomHex(bytes: number): string {
  const b = new Uint8Array(bytes)
  crypto.getRandomValues(b)
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
}

/** An ID for a row made at `ms`; `n` keeps rows made in the same millisecond in order. */
export function idAt(ms: number, n = 0): string {
  const t = Math.max(0, Math.floor(ms)).toString(16).padStart(12, '0').slice(-12)
  return t + (n & 0xffff).toString(16).padStart(4, '0') + randomHex(8)
}

/** A fresh ID, later than any made before it in this tab. */
export function newId(now = Date.now()): string {
  if (now > lastMs) {
    lastMs = now
    seq = 0
  } else {
    seq++
  }
  return idAt(lastMs, seq)
}
