// The equation renderer and its fonts, in a file of their own: fetched the first time text has an equation.
import katex from 'katex'
import 'katex/dist/katex.min.css'

export function toHtml(tex: string, display: boolean): string {
  return katex.renderToString(tex, { displayMode: display, throwOnError: false, output: 'htmlAndMathml' })
}
