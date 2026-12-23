/* Helpers for solving the puzzles of a unit by hand in the running dev app: `await import('/authoring/hand.js')` after look.diagrams(). */
export function hands(unit) {
  const H = (id) => document.getElementById(`${unit}-${id}`)
  const nap = (ms) => new Promise((r) => setTimeout(r, ms))
  const parts = (id) => [...H(id).querySelectorAll('button,[role=tab],[role=button]')]
  const named = (e) => (e.getAttribute('aria-label') || e.innerText || e.textContent || '').trim()
  return {
    H, nap,
    /** Only these pictures, two side by side, small enough for one screenshot. */
    sheet(...ids) {
      for (const e of [document.documentElement, document.body]) e.style.overflowX = 'hidden'
      const f = H(ids[0]).parentElement
      f.style.cssText = 'zoom:.42;display:grid;grid-template-columns:repeat(2,400px);width:820px;overflow:hidden;gap:14px'
      for (const e of f.children) e.style.cssText = ids.some((i) => e === H(i)) ? 'width:390px;overflow:hidden' : 'display:none'
      window.scrollTo(0, 0)
    },
    names: (id) => [...H(id).querySelectorAll('button,[role=button],[role=slider],input')].map((e) => named(e) || e.type).join(' ; '),
    async btn(id, text, n = 1) {
      for (let i = 0; i < n; i++) {
        const b = parts(id).find((e) => named(e).startsWith(text))
        if (!b) return `no ${text}`
        b.dispatchEvent(new MouseEvent('click', { bubbles: true }))
        await nap(30)
      }
      return 'ok'
    },
    async slide(id, k, v) {
      const e = H(id).querySelectorAll('input[type=range]')[k]
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, String(v))
      e.dispatchEvent(new Event('input', { bubbles: true }))
      await nap(40)
      return e.value
    },
    async key(id, k, dir, n = 1) {
      for (let i = 0; i < n; i++) {
        H(id).querySelectorAll('.board-handle')[k].dispatchEvent(new KeyboardEvent('keydown', { key: `Arrow${dir}`, bubbles: true }))
        await nap(12)
      }
    },
    read: (id) => H(id).querySelector('.plot-read')?.innerText.replace(/\n+/g, ' | '),
  }
}
