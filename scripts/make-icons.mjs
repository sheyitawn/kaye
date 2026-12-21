// Draws Kàyé's app icons (PNG + SVG) with no dependencies: letters built from strokes as
// signed distance functions, anti-aliased, encoded with Node's zlib. Run: npm run icons
import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const BG = [0xe2, 0x46, 0x1b]
const FG = [0xff, 0xff, 0xff]

// "Kàyé" in glyph units: x-height 44–70, cap height 30, descender to 86, stroke 7.2.
const H = 3.6
const SHAPES = [
  // K
  { t: 'box', x0: 0, x1: 2 * H, y0: 30, y1: 70 },
  { t: 'cap', ax: 2 * H, ay: 54, bx: 22, by: 30 + H, r: H },
  { t: 'cap', ax: 10, ay: 50.5, bx: 23, by: 70 - H, r: H },
  // à: bowl, stem, grave
  { t: 'ring', cx: 42.6, cy: 57, rMid: 13 - H, half: H },
  { t: 'box', x0: 55.6 - 2 * H, x1: 55.6, y0: 44, y1: 70 },
  { t: 'cap', ax: 39, ay: 31.5, bx: 45, by: 38.5, r: 3 },
  // y
  { t: 'cap', ax: 62.2, ay: 44 + H, bx: 71, by: 68, r: H },
  { t: 'cap', ax: 79, ay: 44 + H, bx: 65.6, by: 82, r: H },
  // é: open bowl, bar, acute
  { t: 'arc', cx: 98.6, cy: 57, rMid: 13 - H, half: H, from: 50, to: 360 },
  { t: 'cap', ax: 93.5, ay: 57, bx: 98.6 + 13 - H, by: 57, r: 3.2 },
  { t: 'cap', ax: 95.6, ay: 38.5, bx: 101.6, by: 31.5, r: 3 },
]
const WORD = { x0: 0, x1: 111.6, y0: 28.5, y1: 85.6 }
/** Glyph units → icon units (100×100): the word fills 76 units across. */
const SCALE = 76 / (WORD.x1 - WORD.x0)
const WC = { x: (WORD.x0 + WORD.x1) / 2, y: (WORD.y0 + WORD.y1) / 2 }

const rad = (deg) => (deg * Math.PI) / 180
function dist(px, py, s) {
  switch (s.t) {
    case 'box': {
      const dx = Math.abs(px - (s.x0 + s.x1) / 2) - (s.x1 - s.x0) / 2
      const dy = Math.abs(py - (s.y0 + s.y1) / 2) - (s.y1 - s.y0) / 2
      return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0)
    }
    case 'cap': {
      const vx = s.bx - s.ax
      const vy = s.by - s.ay
      const t = Math.max(0, Math.min(1, ((px - s.ax) * vx + (py - s.ay) * vy) / (vx * vx + vy * vy)))
      return Math.hypot(px - (s.ax + t * vx), py - (s.ay + t * vy)) - s.r
    }
    case 'ring':
      return Math.abs(Math.hypot(px - s.cx, py - s.cy) - s.rMid) - s.half
    case 'arc': {
      // Drawn clockwise on screen from `from` to `to` degrees (0 = right, 90 = down).
      let a = (Math.atan2(py - s.cy, px - s.cx) * 180) / Math.PI
      if (a < 0) a += 360
      if (a < s.from) a += 360
      if (a >= s.from && a <= s.to) return Math.abs(Math.hypot(px - s.cx, py - s.cy) - s.rMid) - s.half
      const end = (deg) => Math.hypot(px - (s.cx + s.rMid * Math.cos(rad(deg))), py - (s.cy + s.rMid * Math.sin(rad(deg))))
      return Math.min(end(s.from), end(s.to)) - s.half
    }
  }
}
const glyphDist = (gx, gy) => Math.min(...SHAPES.map((s) => dist(gx, gy, s)))

function roundedSquare(px, py, radius) {
  const dx = Math.abs(px - 50) - (50 - radius)
  const dy = Math.abs(py - 50) - (50 - radius)
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius
}

/** size px; radius 0 = full-bleed square; scale shrinks the word about the centre. */
function render(size, { radius = 0, scale = 1 } = {}) {
  const px = new Uint8Array(size * size * 4)
  const unit = 100 / size
  const k = SCALE * scale
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const ux = (x + 0.5) * unit
      const uy = (y + 0.5) * unit
      const bgCov = radius ? Math.max(0, Math.min(1, 0.5 - roundedSquare(ux, uy, radius) / unit)) : 1
      const gx = WC.x + (ux - 50) / k
      const gy = WC.y + (uy - 50) / k
      const fgCov = Math.max(0, Math.min(1, 0.5 - (glyphDist(gx, gy) * k) / unit))
      const i = (y * size + x) * 4
      for (let c = 0; c < 3; c++) px[i + c] = Math.round(BG[c] + (FG[c] - BG[c]) * fgCov)
      px[i + 3] = Math.round(255 * bgCov)
    }
  }
  return encodePng(size, size, px)
}

const CRC = new Int32Array(256).map((_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c
})
function crc32(buf) {
  let c = -1
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}
function encodePng(w, h, rgba) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0
    Buffer.from(rgba.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('')
const r2 = (n) => Math.round(n * 100) / 100
function svgShape(s) {
  switch (s.t) {
    case 'box':
      return `<rect x="${s.x0}" y="${s.y0}" width="${r2(s.x1 - s.x0)}" height="${s.y1 - s.y0}" stroke="none"/>`
    case 'cap':
      return `<line x1="${s.ax}" y1="${s.ay}" x2="${r2(s.bx)}" y2="${r2(s.by)}" stroke-width="${s.r * 2}"/>`
    case 'ring':
      return `<circle cx="${s.cx}" cy="${s.cy}" r="${r2(s.rMid)}" fill="none" stroke-width="${s.half * 2}"/>`
    case 'arc': {
      const p = (deg) => `${r2(s.cx + s.rMid * Math.cos(rad(deg)))} ${r2(s.cy + s.rMid * Math.sin(rad(deg)))}`
      return `<path d="M ${p(s.from)} A ${r2(s.rMid)} ${r2(s.rMid)} 0 ${s.to - s.from > 180 ? 1 : 0} 1 ${p(s.to)}" fill="none" stroke-width="${s.half * 2}"/>`
    }
  }
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="22" fill="${hex(BG)}"/>
  <g transform="translate(50 50) scale(${r2(SCALE)}) translate(${-WC.x} ${-WC.y})" fill="${hex(FG)}" stroke="${hex(FG)}" stroke-linecap="round">
    ${SHAPES.map(svgShape).join('\n    ')}
  </g>
</svg>
`

mkdirSync('public', { recursive: true })
writeFileSync('public/favicon.svg', svg)
writeFileSync('public/pwa-192.png', render(192, { radius: 22 }))
writeFileSync('public/pwa-512.png', render(512, { radius: 22 }))
// Maskable: full bleed, the word kept inside the central safe zone.
writeFileSync('public/pwa-maskable-512.png', render(512, { scale: 0.8 }))
// iOS rounds the corners itself and shows transparency as black.
writeFileSync('public/apple-touch-icon.png', render(180))
console.log('Icons written to public/')
