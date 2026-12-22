# Maths On-Ramp progress

**Now:** unit 1 is live. Units 2 to 11 show as coming soon; the exam, Module Map and completion stay closed until all 11 are in.

## Next
1. Units 2 to 11, one batch each, each with an episode. Each goes live as soon as it is made: add `uN.json`, run `node authoring/coming.mjs math`, look at it with `authoring/look.js`, check, commit, push, `bash authoring/live.sh math uN`.
2. Then the exam pool, the Module Map and the capstone.
3. Then back to Autonomy & Robotics, unit 6.

## Unit status
| Unit | Lessons | Cards | Problems | Pages | Episode | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 Vectors and machines | 12 | 57 | 9 (p1 to p9) | M-1 to M-12 | Four numbers that turn a city | live |

## Numbers in use
Next problem `math-p10`, next notebook page `M-13`.

## Page offsets (PDF page minus printed page)
Strang 11 · Blitzstein & Hwang 17 · Labbe 1. Strang's text is read by machine from a scan, so matrices in it are garbled: work every number out again.

## To resume
Text of the books is in `authoring/raw/math/` (local only). `node authoring/math/build-plan.mjs` rebuilds the ledger and the unit tables in plan.md, and fails if a section has no lesson.
