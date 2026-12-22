// Lists the units of a module that aren't written yet, so the app can show them as coming soon.
// Run after adding a unit:   node authoring/coming.mjs math
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const id = process.argv[2]
const { units } = await import(`./${id}/outline.mjs`)
const dir = `content/modules/${id}/`
const module = JSON.parse(readFileSync(dir + 'module.json', 'utf8'))
module.coming = units.filter((_, i) => !existsSync(`${dir}u${i + 1}.json`)).map((u) => u.title)
writeFileSync(dir + 'module.json', JSON.stringify(module, null, 2) + '\n')
console.log(`${units.length - module.coming.length} of ${units.length} units in the app`)
