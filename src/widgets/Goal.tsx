import { useWon } from './useWon'

/** The line that says what to do, and that you've done it. */
export function Goal({ goal, solved }: { goal?: { text: string }; solved: boolean }) {
  useWon(solved)
  return (
    goal && (
      <div>
        <span className="hull-verdict">{solved ? 'That’s it.' : goal.text}</span>
      </div>
    )
  )
}
