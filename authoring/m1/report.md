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

## Unit 2: Frames, pose and motion
15 lessons, 214 minutes, 223 steps, 71 cards, 6 problems with full solutions, 24 reading chunks (all 13 chapters of *Modern Robotics*, Barfoot ch. 7, Ferreira & Dias ch. 2).

| Objective | Lesson | Tested by | Cards | Problem |
| --- | --- | --- | --- | --- |
| Count the degrees of freedom of a boat, a gripper and a wheeled robot | l1 | sort, typed (number), mcq, match | 4 | p5 |
| Tell a position limit from a velocity limit; spot an underactuated vehicle | l2 | sort, mcq, typed (number), match | 4 | p5 |
| Move a sensor reading from the boat frame to the world frame | l3 | predict, typed (number), mcq, order, notebook | 4 | p6, p8 |
| Build, check, combine and invert rotation matrices | l4 | mcq, typed (number), cloze, typed | 5 |  |
| Add up a gyro exactly; say how far apart two attitudes are | l5 | typed (number), mcq, predict, sort, typed | 5 |  |
| Choose a way to store attitude and say what it costs | l6 | order, typed (number), mcq, sort, match | 4 |  |
| Chain transforms from camera to boat to world | l7 | typed (number), mcq, match, notebook | 5 | p6 |
| Describe motion and force as twist and wrench | l8 | typed (number), mcq, sort | 5 |  |
| Separate heading, course and sideslip in a current | l9 | typed (number), predict, sort, mcq | 5 | p7 |
| Turn a GNSS fix into metres; know when flat stops being good enough | l10 | typed (number), mcq, predict, sort, notebook | 5 | p8 |
| Turn wheel counts into a pose; explain how the error grows | l11 | typed (number), match, order, predict, sort, mcq, notebook | 5 | p9 |
| Plan a path the vehicle can drive, and steer onto it | l12 | predict, typed (number), match, sort, mcq, notebook | 5 |  |
| Write what each sensor measures as a function of the pose | l13 | order, typed (number), match, sort, mcq, notebook | 5 | p10 |
| Say what an arm can reach, how fast and how strongly | l14 | typed (number), mcq, match | 5 |  |
| Choose a planner and a grasp, and say what each promises | l15 | typed (number), sort, match, mcq, order | 5 |  |

**Changed from the plan.** Twelve lessons became fifteen. Turn rates and the matrix exponential, shortest paths and path following, and planning with grasping each got a lesson of their own, because the plan had squeezed them into others.

**New in the app.** `vessel-frame` (boat from above: heading, course and current, or what the boat sees), `drive` (drive a small robot into a parking spot, with the fewest taps checked by a test) and three plot models (odometry, flat Earth, drifting attitude). After a prediction the page now slides to the diagram.

**Numbers.** All 53 number answers, the worked problems and the figures quoted in explanations were worked out a second time by a separate script. Latitudes use WGS-84.

**Worth judging.** Lessons 5 and 12 are the most mathematical. Is the pace right there?
