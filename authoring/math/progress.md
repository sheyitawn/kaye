# Maths On-Ramp progress

**Done:** all 11 units are live with their episodes, and so are the exam, the Module Map, the project and the teach-back.

## Next
Nothing open here. Work goes on in Autonomy & Robotics, unit 6.

## Unit status
| Unit | Lessons | Cards | Problems | Pages | Episode | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 Vectors and machines | 12 | 57 | 9 (p1 to p9) | M-1 to M-12 | Four numbers that turn a city | live |
| 2 Solving for the unknown | 13 | 60 | 11 (p10 to p20) | M-13 to M-25 | Three receipts | live |
| 3 The nearest answer | 10 | 43 | 10 (p21 to p30) | M-26 to M-35 | Ten receipts, no answer | live |
| 4 Directions that stay | 14 | 63 | 12 (p31 to p42) | M-36 to M-49 | A hundred life jackets | live |
| 5 Slopes, sums and areas | 12 | 49 | 12 (p43 to p54) | M-50 to M-61 | Fog, a clock and a dial | live |
| 6 Counting and belief | 16 | 70 | 14 (p55 to p68) | M-62 to M-77 | The red light | live |
| 7 Numbers from chance | 17 | 73 | 14 (p69 to p82) | M-78 to M-94 | Sell your house | live |
| 8 The bell curve and its neighbours | 20 | 94 | 15 (p83 to p97) | M-95 to M-114 | The long gap | live |
| 9 Several at once | 25 | 100 | 22 (p98 to p119) | M-115 to M-139 | One alarm clock | live |
| 10 In the long run | 25 | 98 | 25 (p120 to p144) | M-140 to M-164 | Five naira | live |
| 11 A belief that learns | 26 | 98 | 26 (p145 to p170) | M-165 to M-190 | One word in the dark | live |

## Numbers in use
Next problem `math-p171`, next notebook page `M-194` (M-191 is the Module Map, M-192 the project, M-193 the teach-back).

## Exam
380 questions, two from every lesson, listed in `module.json`. An exam draws 33: three from each unit, never two from the same lesson. Only questions that can be answered on their own are in: none that says "same numbers" or needs the picture above it.

## Page offsets (PDF page minus printed page)
Strang 11 · Blitzstein & Hwang 17 · Labbe 1. Strang's text is read by machine from a scan, so matrices in it are garbled: work every number out again.

## To resume
Text of the books is in `authoring/raw/math/` (local only). `node authoring/math/build-plan.mjs` rebuilds the ledger and the unit tables in plan.md, and fails if a section has no lesson.
