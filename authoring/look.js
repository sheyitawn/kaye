/*
 * Shows a whole unit at once in the running dev app, to catch what a phone screen would cut off.
 * In the browser console of the dev server, with the app open:
 *   const look = await import('/authoring/look.js')
 *   await look.text('m1', 'u2')      // every text and equation; returns what is too wide
 *   await look.diagrams('m1', 'u2')  // every diagram, one under the other
 *   await look.show({ widget: 'hull', params: {} })  // any diagram
 *   look.close()
 */
const loaded = (part) => performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(part))
let root, host

async function open(render) {
  const React = (await import(/* @vite-ignore */ loaded('/deps/react.js'))).default
  const { createRoot } = (await import(/* @vite-ignore */ loaded('react-dom_client.js'))).default
  close()
  // A layer left by an earlier import of this file would hide the new one.
  document.querySelectorAll('.look-host').forEach((e) => e.remove())
  host = document.createElement('div')
  host.className = 'look-host'
  host.style.cssText = 'position:absolute;inset:0 auto auto 0;width:100%;background:var(--bg);z-index:9999;padding:0 20px;box-sizing:border-box'
  document.body.append(host)
  root = createRoot(host)
  root.render(await render(React.createElement))
  await new Promise((r) => setTimeout(r, 2500))
}
export function close() {
  root?.unmount()
  host?.remove()
  root = host = undefined
}
const unit = async (module, name) => (await import(/* @vite-ignore */ `/content/modules/${module}/${name}.json?import`)).default

export async function text(module, name) {
  const u = await unit(module, name)
  await open(async (h) => {
    const { Rich, Inline } = await import(/* @vite-ignore */ loaded('/src/ui/Rich.tsx'))
    const out = []
    const add = (where, v, small) => v && out.push(h('div', { key: out.length, 'data-k': where, style: small ? { padding: '0 34px 0 14px' } : {} }, h(small ? Inline : Rich, { text: v })))
    for (const l of u.unit.lessons) {
      for (const s of l.steps) {
        for (const k of ['prompt', 'text', 'body', 'example', 'explanation', 'modelAnswer', 'check']) add(`${s.id} ${k}`, k === 'text' ? s.text?.replaceAll('___', '_') : s[k])
        const small = [...(s.options ?? []), ...(s.items ?? []).map((i) => i.text ?? i), ...(s.keyPoints ?? []), ...(s.categories ?? []), ...(s.pairs ?? []).flat()]
        small.forEach((v) => add(`${s.id} option`, v, true))
      }
      for (const c of l.cards) for (const k of ['front', 'back']) add(`${c.id} ${k}`, c[k])
    }
    for (const p of u.problems ?? []) for (const k of ['prompt', 'solution']) add(`${p.id} ${k}`, p[k])
    return h('div', null, out)
  })
  const wide = [...host.querySelectorAll('[data-k]')].flatMap((e) => {
    const over = [e, ...e.querySelectorAll('.math, .katex-display, pre, .table')].filter((x) => x.clientWidth && x.scrollWidth > x.clientWidth + 1)
    return over.length ? [`${e.dataset.k}: ${over.map((x) => `${x.tagName === 'PRE' ? 'code ' : ''}${x.scrollWidth}/${x.clientWidth}`).join(', ')}`] : []
  })
  return { texts: host.querySelectorAll('[data-k]').length, badEquations: host.querySelectorAll('.katex-error').length, wide }
}

export async function diagrams(module, name, only) {
  const u = await unit(module, name)
  const steps = u.unit.lessons.flatMap((l) => l.steps).filter((s) => s.diagram && (!only || s.id.includes(only)))
  await open(async (h) => {
    const { Diagram } = await import(/* @vite-ignore */ loaded('/src/widgets/Diagram.tsx'))
    return h('div', null, steps.map((s) => h('section', { key: s.id, id: s.id }, h('small', null, s.id), h(Diagram, { spec: s.diagram, interactive: true }))))
  })
  return steps.map((s) => `${s.id} ${s.diagram.widget} ${Math.round(document.getElementById(s.id).getBoundingClientRect().height)} px`)
}

/** Any diagrams, before they are in a lesson: await look.show({ widget: 'hull', params: {} }) */
export async function show(...specs) {
  await open(async (h) => {
    const { Diagram } = await import(/* @vite-ignore */ loaded('/src/widgets/Diagram.tsx'))
    return h('div', null, specs.map((spec, i) => h('section', { key: i, id: `show-${i}` }, h(Diagram, { spec, interactive: true }))))
  })
}

/** The steps where you tap parts of a picture, ready to be answered: they show the result after the last tap. */
export async function labels(module, ...names) {
  const steps = (await Promise.all(names.map((n) => unit(module, n)))).flatMap((u) => u.unit.lessons.flatMap((l) => l.steps)).filter((s) => s.type === 'label')
  await open(async (h) => {
    const React = (await import(/* @vite-ignore */ loaded('/deps/react.js'))).default
    const [{ LabelInput }, { checkAnswer }] = await Promise.all([import(/* @vite-ignore */ loaded('/src/steps/Steps.tsx')), import(/* @vite-ignore */ loaded('/src/engine/answer.ts'))])
    const One = ({ step }) => {
      const [result, setResult] = React.useState(null)
      return h('section', { id: step.id, 'data-score': result?.score }, h('small', null, step.id), h('p', null, step.prompt), h(LabelInput, { step, revealed: !!result, result, onResponse: (r) => r && setResult(checkAnswer(step, r)) }))
    }
    return h('div', null, steps.map((step) => h(One, { key: step.id, step })))
  })
  return steps
}
