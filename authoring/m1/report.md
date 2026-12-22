# M1 build report

One entry per unit: what was built, how the objectives are covered, and what to look at when judging it.

## Unit 1: The autonomy loop
6 lessons, 88 minutes, 82 steps, 30 cards, 4 problems with full solutions, 8 reading chunks.

| Objective | Taught | Tested by | Cards | Problem |
| --- | --- | --- | --- | --- |
| Trace one decision through sense, estimate, decide, act | l1 s3, s9 | order, sort, match, mcq, typed | 5 | |
| Say what feedback and feedforward can and cannot fix | l2 s3, s6 | label, predict, sort, multi, mcq | 5 | |
| Compute what loop gain does to a disturbance and a modelling error | l3 s3, s7, s10 | typed (number), predict, match, notebook | 5 | p1, p3 |
| Explain how delay, noise and high gain turn feedback against you | l4 s2, s5, s9 | predict, mcq, cloze, sort, typed | 5 | p4 |
| Predict the steady error and response of each simple controller | l5 s2, s4, s6, s9 | predict, typed, match, sort | 5 | |
| Turn speed and damping into PI gains; draw the switching logic | l6 s2, s6, s8, s10 | typed (number), predict, mcq, notebook | 5 | p2 |

**Changed from the plan.** "On-off, P, PI and logic" became two lessons, because PI design by choosing speed and damping, two degrees of freedom, state machines and selectors needed their own room.

**Numbers.** Every figure a lesson quotes for the simulated boat is checked against the plot model in `tests/plot.test.ts`. The boat is an illustration (first order, thrust and wind in the same units), not a measured hull.

**Episode.** "Put a loop around it", 12 minutes, 5 chapters, recorded with two Kokoro voices (Puck and Heart). Nobody has listened to it yet: it was checked with Windows' speech recognition, which caught 81% of the words, with the misses mostly in very short lines. Each fact's page is listed under `reviewNotes` in `content/episodes/m1.json`, with the invented illustrations marked as such.

**Worth judging.** Is the maths in lessons 3 and 6 at the right depth? Are the boat examples close enough to yours?
