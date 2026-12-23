export interface ExamCandidate {
  id: string
  unitId: string
  lessonId: string
}

const mixed = <T,>(list: T[], rng: () => number) => {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * The questions of a module exam. Every unit gets its turn, so no exam leaves one out by luck,
 * and no lesson comes up twice while its unit has others. Then everything is mixed.
 */
export function drawExam(pool: ExamCandidate[], n: number, rng: () => number = Math.random): string[] {
  const units = mixed([...new Set(pool.map((c) => c.unitId))], rng).map((id) => {
    const seen = new Set<string>()
    const own = mixed(pool.filter((c) => c.unitId === id), rng)
    const first = own.filter((c) => !seen.has(c.lessonId) && seen.add(c.lessonId))
    return [...first, ...own.filter((c) => !first.includes(c))]
  })
  const picked: string[] = []
  for (let round = 0; picked.length < Math.min(n, pool.length); round++) {
    for (const own of units) if (own[round] && picked.length < n) picked.push(own[round].id)
  }
  return mixed(picked, rng)
}
