import { content, moduleLessons } from '../content'
import { Empty, Inline, PageHeader, Rich } from '../ui/common'
import { Icon } from '../ui/Icon'
import { href } from '../router'
import { ModuleEpisodes } from './Listen'

/** Everything in a module that is still being written, to read and try before it goes live. */
export function DraftScreen({ id }: { id: string }) {
  const m = content.modules.get(id)
  if (!m || m.status !== 'draft') return <Empty>No draft to show. Turn on “Show draft modules” in Settings first.</Empty>
  const cards = moduleLessons(m).reduce((n, l) => n + l.cards.length, 0)
  return (
    <div>
      <PageHeader title={m.title} sub={`Draft · ${m.units.length} unit${m.units.length === 1 ? '' : 's'}, ${moduleLessons(m).length} lessons, ${cards} cards so far`} back={`module/${id}`} />
      {m.units.map((u) => (
        <section key={u.id}>
          <div className="section-title">{u.title}</div>
          <div className="card">
            <ul className="list">
              {u.lessons.map((l) => (
                <li key={l.id}>
                  <a className="row" href={href('lesson', l.id)} style={{ minHeight: 44, textDecoration: 'none', color: 'inherit' }}>
                    <span className="grow">
                      <strong>{l.title}</strong>
                      <span className="small muted" style={{ display: 'block' }}>
                        {l.minutes} min · {l.steps.length} steps
                      </span>
                    </span>
                    <Icon name="chevron" size={20} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <ModuleEpisodes moduleId={id} unitId={u.id} />
          <details className="card draft-more">
            <summary>Cards ({u.lessons.reduce((n, l) => n + l.cards.length, 0)})</summary>
            <ul className="list small">
              {u.lessons.flatMap((l) =>
                l.cards.map((c) => (
                  <li key={c.id}>
                    <strong>
                      <Inline text={c.front} />
                    </strong>
                    <Rich text={c.back} />
                  </li>
                )),
              )}
            </ul>
          </details>
        </section>
      ))}
      {m.problems.length > 0 && (
        <details className="card draft-more">
          <summary>Problems with solutions ({m.problems.length})</summary>
          <ul className="list small">
            {m.problems.map((p) => (
              <li key={p.id}>
                <Rich text={p.prompt} />
                <details>
                  <summary>Solution</summary>
                  <Rich text={p.solution} />
                </details>
              </li>
            ))}
          </ul>
        </details>
      )}
      {m.reading.length > 0 && (
        <details className="card draft-more">
          <summary>Reading guide ({m.reading.reduce((n, r) => n + r.chapters.reduce((k, c) => k + c.chunks.length, 0), 0)} chunks)</summary>
          <ul className="list small">
            {m.reading.map((r) => (
              <li key={r.bookId}>
                <strong>{m.books.find((b) => b.id === r.bookId)?.title}</strong>
                {r.chapters.flatMap((ch) =>
                  ch.chunks.map((c) => (
                    <details key={c.id}>
                      <summary>
                        {ch.title}
                        {c.title ? `: ${c.title}` : ''} (pp. {c.pages})
                      </summary>
                      <p>Before reading</p>
                      <ul>{c.preQuestions.map((q) => <li key={q}><Inline text={q} /></li>)}</ul>
                      <p>While reading</p>
                      <ul>{c.cueQuestions.map((q) => <li key={q}><Inline text={q} /></li>)}</ul>
                      <p>Recall</p>
                      <ul>{c.recallKeyPoints.map((q) => <li key={q}><Inline text={q} /></li>)}</ul>
                    </details>
                  )),
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
