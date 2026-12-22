import { useEffect, useRef } from 'react'
import { play } from '../ui/sound'

/** Plays the "correct" sound the first time a puzzle is solved. */
export function useWon(solved: boolean) {
  const won = useRef(false)
  useEffect(() => {
    if (solved && !won.current) {
      won.current = true
      play('correct')
    }
  }, [solved])
}
