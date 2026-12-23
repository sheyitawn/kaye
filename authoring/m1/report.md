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

## Unit 3: Staying upright
15 lessons, 210 minutes, 229 steps, 63 cards, 6 problems with full solutions, 18 reading chunks (all 15 chapters of *Basic Naval Architecture*).

| Objective | Lesson | Tested by | Cards | Problem |
| --- | --- | --- | --- | --- |
| Find the draught of a loaded hull | l1 | typed (number), mcq, order, predict, match | 4 | p11 |
| Compare hulls by coefficients and Froude number | l2 | typed (number), match, sort, mcq | 4 | p12 |
| Find the centre of gravity from the parts | l3 | typed (number), order, notebook, mcq, multi | 4 | p11 |
| Compute GM and the righting moment; say where BM comes from | l4 | label, predict, typed (number), order, cloze, mcq | 5 | p11 |
| Predict what beam and hull spacing do to GM | l5 | typed (number), predict, mcq, match | 5 | p12, p13 |
| Load a boat within limits of trim and GM | l6 | typed (number), order, predict (loading puzzle), mcq | 4 | p11 |
| Say what loose water, a hanging load and the ground take off GM | l7 | predict, typed (number), multi, mcq, sort | 4 | |
| Predict a lean; tell loll from an off-centre load | l8 | typed (number), predict, sort, mcq | 4 | p11, p13 |
| Read a GZ curve and choose the change that helps most | l9 | typed (number), predict, match, mcq | 4 | p14 |
| Find how far a gust throws a boat; check the IMO limits | l10 | typed (number), predict, order, multi, notebook, mcq | 5 | p14 |
| Measure a real hull with Simpson's rule | l11 | order, cloze, typed (number), mcq, match, notebook | 4 | p14 |
| Plan and read an inclining test | l12 | typed (number), order, multi, mcq, notebook | 4 | p15 |
| Turn a roll period into GM | l13 | typed (number), predict, sort, order, mcq, notebook | 4 | p15 |
| Say how a flooded boat floats | l14 | sort, typed (number), match, mcq, order | 4 | p13, p16 |
| Name what goes wrong at a launch and in waves | l15 | typed (number), match, mcq, sort | 4 | |

**Changed from the plan.** Seven lessons became fifteen. Loading, loose water, large angles, gusts, measuring a hull, the inclining test and flooding each needed room for worked numbers.

**New in the app.** `hull` (a boat from behind that you tip and let go: one or two hulls, loose water, hanging loads, the GZ curve), `stow` (a loading puzzle with 31 answers out of 1,120), three plot models (gust, rolling, KM of a box), tables in lesson text, and a tap-the-point question on the hull. Answers to tap questions now give the part's name, also in units 1 and 2.

**Numbers.** All 58 number answers and 77 figures from the problems and explanations were worked out a second time by a separate script. The hull diagram has its own tests against the book's formulas.

**Episode.** "Thirty men running", 11 minutes, 6 chapters: the warship Vasa and the test that was right. Speech recognition caught 81% of the words. The story uses only what the Vasa Museum's pages say.

**Limits.** The book is written for ships of 24 m and more. The lessons say which parts carry over to a small boat and which numbers don't. The test hull is an illustration, not a measured boat.

**Worth judging.** Lessons 9 and 10 carry the most ideas per minute. Is the loading puzzle in lesson 6 fun or fiddly?

## Unit 4: Signals
18 lessons, 249 minutes, 284 steps, 76 cards, 7 problems with full solutions, 14 reading chunks (chapters 2, 3, 5 to 9, 12, 14 to 16 and 19 to 21 of Smith’s guide to digital signal processing, free at dspguide.com).

| Objective | Lesson | Tested by | Cards | Problem |
| --- | --- | --- | --- | --- |
| Choose a sample rate | l1 | typed (number), predict, mcq | 4 | p17 |
| Predict a false frequency and stop it at the sensor | l2 | predict (wheel), typed (number), mcq | 5 | p17, p20 |
| Work out what averaging buys | l3 | typed (number), predict | 4 | p18 |
| Tell noise from bias and rounding | l4 | sort, predict, typed (number), match | 4 | p18 |
| Test for linearity; use superposition | l5 | typed (number), predict | 4 | |
| Convolve by hand | l6 | typed (number), predict (sliding weights), notebook | 4 | p19 |
| Read a filter from its weights | l7 | typed (number), predict (find the weights) | 4 | p19 |
| Find a known shape in noise | l8 | typed (number), predict | 4 | |
| Explain the DFT as matching against sines | l9 | predict (mixer), typed (number) | 4 | |
| Turn FFT output into hertz and sizes | l10 | typed (number), predict | 4 | p20 |
| Spot leakage; choose a window | l11 | predict, typed (number) | 4 | p20, p22 |
| Plan a measurement; read a machine from its spectrum | l12 | predict, typed (number), sort, mcq | 5 | p20 |
| Decide which response to judge a filter by | l13 | predict, typed (number) | 4 | p22 |
| Choose the length of an average and state its price | l14 | predict, typed (number) | 5 | p21, p22 |
| Design a filter that separates two frequencies | l15 | predict, typed (number) | 4 | p22 |
| Design one-line filters | l16 | predict, typed (number) | 5 | p21 |
| Turn delay into lag; choose a filter for a loop | l17 | predict, typed (number), sort, mcq, match, order | 4 | p21 |
| Blend a gyro and an accelerometer | l18 | predict, typed (number), match | 4 | p23 |

**Changed from the plan.** Seven lessons became eighteen. No supplied book covers this subject, so the unit follows Smith’s guide, which its author put online free of charge. The lessons paraphrase and link to it; nothing is copied. Blending two sensors (lesson 18) is new: it gives a working angle now and prepares the Kalman filter.

**New in the app.** `wheel` (a wheel and what a camera sees of it), `convolve` (slide weights over a signal, or find the weights that make a given output), `mixer` (build a wave from sines and hear it), ten plot models, and a button in Read that opens an online chapter.

**Numbers.** All 53 number answers and 131 figures from lessons and problems were worked out a second time by a separate script. The signal code has 13 tests of its own.

**Episode.** "The wheel that turned backwards", 11 minutes, 6 chapters: false wobbles, averaging, Fourier and Lagrange, a propeller heard in a hiss, and what calm costs. Speech recognition caught 78% of the words, with the misses again mostly in very short lines. The car wheel, the road sign and the crooked compass are illustrations, marked as such in `reviewNotes`.

**Limits.** The heading loop in lesson 17 and the two sensors in lesson 18 are simulated, with noise chosen for illustration.

**Worth judging.** Lessons 6 to 11 are the abstract stretch. Do the interactive pictures carry it?

## Unit 5: Models that move
18 lessons, 249 minutes, 295 steps, 79 cards, 12 problems with full solutions, 14 reading chunks (*Feedback Systems* 2-5 to 2-11 and chapters 3 to 6).

| Objective | Lesson | Tested by | Cards | Problem |
| --- | --- | --- | --- | --- |
| Say what has to be in a state, and test it | l1 | match, predict (portrait), typed (number), mcq, sort | 4 |  |
| Write a boat in state-space form | l2 | typed (number), predict (plot), mcq, order, match | 5 | p24 |
| Simulate with Euler steps; choose the step | l3 | typed (number), order, predict (plot), typed, match | 4 | p25 |
| Build a model from balances | l4 | typed (number), sort, predict (plot), mcq, typed | 4 | p35 |
| Get a model from a push test | l5 | order, typed (number), predict (plot), typed, mcq | 5 | p26 |
| Give the range over which a model holds | l6 | mcq, sort, typed (number), predict (plot), multi | 5 | p27 |
| Recognise the same models elsewhere | l7 | typed (number), match, predict (plot), mcq, order | 4 |  |
| Read a phase portrait | l8 | typed (number), predict (portrait), mcq, typed, match | 4 |  |
| Find resting points and limit cycles | l9 | typed (number), sort, predict (portrait), typed, mcq | 4 | p28 |
| Tell stable from asymptotically stable from unstable | l10 | sort, typed (number), match, predict (portrait), mcq | 4 | p28 |
| Decide local stability from eigenvalues | l11 | typed (number), predict (poles), match, multi, cloze | 5 | p29 |
| Split a motion into modes | l12 | typed (number), predict (portrait), predict (plot), match, mcq | 4 | p30 |
| Make a model exact from tick to tick | l13 | typed (number), mcq, predict (plot), multi, sort | 4 | p25, p31 |
| Prove stability with energy; design with it | l14 | predict (plot), typed (number), order, match, predict (portrait) | 5 | p32 |
| Find a region of attraction and a tipping point | l15 | mcq, predict (plot), typed (number), order, sort | 5 | p32, p33 |
| Read the four numbers of a step | l16 | match, typed (number), predict (plot), mcq, typed | 4 | p34 |
| Read gain, lag, peak and bandwidth | l17 | typed (number), predict (plot), match, mcq, order | 4 | p34 |
| Linearise about a cruising speed | l18 | typed (number), predict (plot), order, mcq, typed | 5 | p35 |

**Changed from the plan.** Nine lessons became eighteen. Simulation, push tests, the range of a model, limit cycles, sampling and tipping points each got a lesson of their own.

**New in the app.** `portrait` (tap a state and watch where it goes: a drifting boat, a rolling hull, a pendulum, a tanker, a boat at its angle of loll, hares and lynxes; used in 10 steps, 3 of them puzzles), `poles` (drag the eigenvalues and see the motion), and fourteen plot models.

**Numbers.** All 57 number answers and 77 figures from the last five lessons and the problems were worked out a second time by a separate script. The motion code has tests of its own.

**Corrections to the book.** The tanker of example 5.8 has printed matrices that don't follow from its own parameters. The lesson uses the ones I worked out; the conclusion is the same. Figure 5.9 is a source, not a saddle. Both are in the errata table.

**Episode.** "The ship that won’t go straight", 10 minutes, 6 chapters: what a state is, maps with arrows, the tanker, energy that only falls, and a lagoon that tips. Speech recognition caught 80% of the words, with the misses mostly in very short lines. The leaf, the broom, the marble and the village are illustrations, marked as such in `reviewNotes`.

**Limits.** The boat's drag (4v + 16v² newtons), its roll and its mooring are invented but plausible values, not measurements. Replace them with the user's own after a push test.

**Worth judging.** Lessons 12 to 14 are the most mathematical. Do they stay tied to something you can see?

## Unit 6: Frequency and PID (23 December 2026)

**What's in it.** 27 lessons (392 minutes), 116 cards, 20 worked problems, 25 reading chunks for chapters 9 to 14 of *Feedback Systems*, and one recorded episode. Section 12.4 waits for unit 10.

**Changed from the plan.** Twelve lessons became twenty-seven. Transfer functions, Nyquist, margins, tuning, windup, writing PID as code, loop shaping, root locus, nested loops, robustness and fundamental limits each got room of their own.

**New in the app.** `expo` (drag a point s and see what the system makes of it), `route` (light up the way through a loop), `bode` and `nyquist` (live curves with margins and the closed loop's answer), `sweep` (shake a boat rhythm by rhythm, then lay a model over your notes), `bump` (lay a ruler on a push test), `locus` (watch the poles move), and eight plot models: PID loops with limits and delay, a relay, windup, nested loops, the waterbed, a wrong-way start.

**Numbers.** All 77 number answers and 104 further figures from the lessons and problems were worked out a second time by a separate script that shares no code with the app. Every puzzle was solved by hand in the running app.

**Corrections to the book.** The stability margin the book gives for the loop 3/(s + 1)³ doesn't fit its own curve: it's 0.45, not 0.46. The lessons use their own numbers.

**Episode.** "Half a swing late", 10 minutes, 6 chapters: a hotel shower, where a loop's swinging comes from, PID as now, past and trend, the push test of 1942, and the waterbed. Speech recognition caught 78% of the words. The shower and the wind that holds a boat two degrees off are illustrations.

**Limits.** The boats' gains, lags and delays are invented but plausible. Replace them with the user's own after a push test.

**Worth judging.** Lessons 9 to 12 (Nyquist, margins, Bode's law) are the steepest. Do they stay tied to the boat?
