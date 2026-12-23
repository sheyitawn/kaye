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

**Corrections to the book.** The tanker of example 5.8 has printed matrices that don't follow from its own parameters. The lesson uses the ones I worked out; the conclusion is the same. The equations printed beside figure 5.9 have the eigenvalues 1 and 3, which makes a source; the picture shows a saddle, so the two don’t belong together. Both are in the errata table.

**Episode.** "The ship that won’t go straight", 10 minutes, 6 chapters: what a state is, maps with arrows, the tanker, energy that only falls, and a lagoon that tips. Speech recognition caught 80% of the words, with the misses mostly in very short lines. The leaf, the broom, the marble and the village are illustrations, marked as such in `reviewNotes`.

**Limits.** The boat's drag (4v + 16v² newtons), its roll and its mooring are invented but plausible values, not measurements. Replace them with the user's own after a push test.

**Worth judging.** Lessons 12 to 14 are the most mathematical. Do they stay tied to something you can see?

## Unit 6: Frequency and PID
27 lessons, 392 minutes, 360 steps, 116 cards, 20 problems with full solutions, 25 reading chunks.

| Objective | Lesson | Tested by | Cards | Problem |
| --- | --- | --- | --- | --- |
| Say what a transfer function is, and use it on one signal | l1 | typed (number), match, predict (expo), mcq, multi, typed | 4 | m1-p36 |
| Go between a differential equation and a transfer function | l2 | cloze, typed (number), match, mcq, predict (expo) | 5 | m1-p36 |
| Use the Laplace transform to find a response and where it ends | l3 | predict (plot), typed (number), mcq, order, cloze | 4 | m1-p36 |
| Reduce a loop to one transfer function | l4 | typed (number), cloze, match, predict (route), mcq, order | 4 | m1-p37 |
| Read a system from its poles and zeros, and spot what cancelling hides | l5 | multi, sort, predict (expo), typed (number), predict (plot), mcq | 4 | m1-p38 |
| Read gain and lag off a Bode plot | l6 | typed (number), predict (bode), match, cloze, mcq | 5 |  |
| Sketch a Bode plot from its corners | l7 | order, typed (number), predict (bode), sort, mcq | 4 | m1-p39 |
| Get a model, delay included, from a frequency test | l8 | typed (number), multi, predict (sweep), mcq, match | 4 | m1-p40 |
| Explain how gain and delay together make a loop swing | l9 | typed (number), predict (plot), order, mcq, typed | 4 |  |
| Judge a closed loop with the Nyquist curve | l10 | typed (number), predict (nyquist), match, mcq | 5 | m1-p41 |
| Find the gain, phase, delay and stability margins | l11 | typed (number), cloze, predict (bode), predict (nyquist), match | 5 | m1-p41 |
| Say why gain can’t fall steeply, and what a wrong-way start costs | l12 | typed (number), predict (bode), mcq, predict (plot), multi | 4 | m1-p42 |
| Predict the swing of an on-off loop, and say when gains can’t build up | l13 | typed (number), predict (plot), mcq, sort | 4 |  |
| Predict how each term changes the response | l14 | sort, typed (number), predict (plot), match, mcq | 5 |  |
| Work out I and PI gains for a first-order boat | l15 | typed (number), predict (plot), multi, order | 4 | m1-p44 |
| Work out PD and PID gains for a boat that turns | l16 | typed (number), predict (plot), mcq, match | 4 | m1-p45 |
| Tune from a push test and check the margins | l17 | predict (bump), typed (number), cloze, mcq, multi | 4 | m1-p46 |
| Tune from a relay test, and choose between the methods | l18 | cloze, predict (plot), typed (number), predict (bode), match, mcq, typed | 4 | m1-p43 |
| Explain windup and add anti-windup | l19 | typed (number), order, predict (plot), mcq, sort | 4 | m1-p47 |
| Filter the D, weigh the target, and switch without a kick | l20 | typed (number), predict (plot), mcq, match | 4 | m1-p48 |
| Write a PID that runs on a computer | l21 | order, typed (number), match, multi, predict (plot), mcq | 5 | m1-p49 |
| Read the four sensitivities and say what a controller costs | l22 | match, typed (number), mcq, predict (bode), multi | 5 | m1-p50 |
| Shape a loop with lead and lag | l23 | sort, typed (number), cloze, predict (bode), match, mcq | 4 | m1-p51 |
| Read a root locus and choose a gain from it | l24 | predict (locus), typed (number), sort, mcq | 4 | m1-p52 |
| Split a hard problem into a fast and a slow loop | l25 | predict (plot), multi, typed (number), order, match, mcq | 4 | m1-p53 |
| Say how wrong a model may be | l26 | sort, predict (plot), typed (number), mcq | 4 | m1-p54 |
| Name the limits set by delay, wrong-way starts, falling over and weak motors | l27 | predict (plot), typed (number), predict (nyquist), mcq, match | 5 | m1-p55 |

**Changed from the plan.** Twelve lessons became twenty-seven. Transfer functions, Nyquist, margins, tuning, windup, writing PID as code, loop shaping, root locus, nested loops, robustness and fundamental limits each got room of their own.

**New in the app.** `expo` (drag a point s and see what the system makes of it), `route` (light up the way through a loop), `bode` and `nyquist` (live curves with margins and the closed loop's answer), `sweep` (shake a boat rhythm by rhythm, then lay a model over your notes), `bump` (lay a ruler on a push test), `locus` (watch the poles move), and eight plot models: PID loops with limits and delay, a relay, windup, nested loops, the waterbed, a wrong-way start.

**Numbers.** All 77 number answers and 104 further figures from the lessons and problems were worked out a second time by a separate script that shares no code with the app. Every puzzle was solved by hand in the running app.

**Corrections to the book.** The stability margin the book gives for the loop 3/(s + 1)³ doesn't fit its own curve: it's 0.45, not 0.46. The lessons use their own numbers.

**Episode.** "Half a swing late", 10 minutes, 6 chapters: a hotel shower, where a loop's swinging comes from, PID as now, past and trend, the push test of 1942, and the waterbed. Speech recognition caught 78% of the words. The shower and the wind that holds a boat two degrees off are illustrations.

**Limits.** The boats' gains, lags and delays are invented but plausible. Replace them with the user's own after a push test.

**Worth judging.** Lessons 9 to 12 (Nyquist, margins, Bode's law) are the steepest. Do they stay tied to the boat?

## Unit 7, Belief

30 lessons, 427 minutes, 392 steps, 117 cards, 27 problems with full solutions, 18 reading chunks.

| Objective | Lesson | Tested by | Cards | Problem |
| --- | --- | --- | --- | --- |
| Blend a prediction with a reading by hand, and say why the blend beats both | l1 | typed (number), predict (fuse), mcq, cloze, predict (track), order | 4 | m1-p56 |
| Pick g and h by where they put the poles, and predict lag and jitter | l2 | typed (number), predict (plot), cloze, predict (track), match, mcq | 4 | m1-p56 |
| Tell a certain conclusion from a likely one, and say what noise really is | l3 | sort, predict (clues), typed (number), match, multi, mcq | 4 | m1-p57 |
| Get from what a sensor does to what you should believe | l4 | mcq, cloze, typed (number), predict (rounds), order, predict (plot) | 4 | m1-p57 |
| Decide with a belief and the price of each mistake | l5 | typed (number), mcq, predict (belief), predict (plot), sort | 4 | m1-p58 |
| Say when two readings count as two, and repair it when they don't | l6 | sort, mcq, predict (clues), typed (number), predict (plot), match | 5 | m1-p59 |
| Read a Bayesian network: its product, what is linked, what explains what away | l7 | typed (number), match, predict (clues), mcq, order | 4 | m1-p60 |
| Say what a state must hold, and spot what is missing | l8 | sort, predict (clues), mcq, multi, cloze | 4 | m1-p63 |
| Write a motion law and a sensor law as tables, and name the two beliefs | l9 | typed (number), match, predict (clues), sort, order, mcq | 4 | m1-p61 |
| Run predict and update on a small state, step by step | l10 | typed (number), cloze, predict (rounds), mcq, match | 4 | m1-p62 |
| Derive the filter from Bayes, total probability and Markov | l11 | mcq, typed, order, match, multi | 3 | m1-p63 |
| Spot a broken Markov assumption, and repair it | l12 | predict (seabed), mcq, typed (number), sort, match | 3 | m1-p64 |
| Turn a smooth belief into cells, and choose their size | l13 | typed (number), predict (plot), match, mcq | 4 | m1-p65 |
| Localise a boat with nothing but a depth sounder and a map | l14 | typed (number), mcq, predict (seabed), sort | 4 | m1-p66 |
| Write predict and update, and test them | l15 | mcq, typed (number), order, match, multi | 4 | m1-p67 |
| Estimate the cost of a grid, and cut it down | l16 | typed (number), predict (plot), match, sort, mcq | 4 | m1-p67 |
| Add up evidence in log odds with an inverse model | l17 | typed (number), predict (ping), sort, match, mcq | 4 | m1-p68 |
| Measure doubt as entropy | l18 | typed (number), predict (bits), mcq, match | 4 | m1-p69 |
| Choose the look that is worth most | l19 | typed (number), predict (lost), mcq, sort | 3 | m1-p70 |
| Measure the price of a wrong belief | l20 | typed (number), predict (bits), sort, match, predict (plot), mcq | 4 | m1-p71 |
| Say why robots love the bell, and when it is the wrong shape | l21 | sort, typed (number), predict (plot), match, multi, mcq | 4 | m1-p72 |
| Derive the product of bells, and fuse with inverse covariances | l22 | typed (number), mcq, predict (bells), predict (meld), match | 4 | m1-p73 |
| Push a mean and a covariance through a matrix, and add noise | l23 | typed (number), predict (mould), predict (state), mcq, match | 4 | m1-p74 |
| Draw the ellipse of a covariance, and choose its size | l24 | typed (number), predict (mould), sort, match, mcq | 4 | m1-p75 |
| Correct a hidden quantity through its link to a measured one | l25 | typed (number), mcq, predict (cloud), match, multi | 4 | m1-p76 |
| Gate a reading by its Mahalanobis distance | l26 | typed (number), predict (gate), sort, match, mcq | 4 | m1-p77 |
| Push a bell through a curve, and say when the straight line fails | l27 | typed (number), predict (banana), sort, match, mcq | 4 | m1-p78 |
| Draw correlated samples, and test a formula by simulation | l28 | typed (number), predict (mould), mcq, order | 3 | m1-p79 |
| Bound the error of any estimator, and place beacons by it | l29 | predict (plot), typed (number), predict (beacons), sort, mcq | 4 | m1-p80 |
| Read and steer a Gaussian process | l30 | typed (number), predict (ribbon), match, sort, mcq | 4 | m1-p81 |

Problem m1-p82 is one full round by hand and uses lessons 22 to 26 together.

**Changed from the plan.** Thirteen lessons became thirty. The grid filter got four lessons of its own (by hand, on a map of depths, in code, and what it costs), information got three (bits, where to look next, distance between beliefs), and moving, multiplying and conditioning bells got one each, because the Kalman filter of unit 8 is made of nothing else.

**New in the app.** `clues` (a network you can put evidence into), `rounds` (a belief that hears and moves), `seabed` (find the boat by the depth), `ping` (a beam and a row of cells), `bits` (bars and the doubt in them), `lost` (search a basin), `gate`, `banana` (a bell sent round a bend), `beacons`, `ribbon` (a belief about a whole line), `mould` (a matrix that shapes a cloud), and ten plot models.

**Numbers.** All 65 number answers and 98 further figures from the lessons and problems were worked out a second time by a separate script that shares no code with the app, many of them by simulation. Every puzzle was solved in the running app. The Python in lessons 15, 24 and 28 and in problem m1-p67 was read through but not run: there is no Python on this computer.

**Corrections to the books.** The reading guide asks about each of these.
- Thrun, equation (4.21): the starting log odds are printed upside down, against the book's own definition (4.13).
- Ferreira & Dias, 1.3.3: the weighted mean uses spreads as weights, not one over the variance.
- Labbe, chapter 5: calls a density of 2.7% a probability (the book corrects it further on), and lets the central limit theorem speak about many measurements. It speaks about sums and averages.
- Labbe, 7.2: a larger covariance is said to mean a stronger link. That depends on the units; only the correlation says it.

**Limits.** Chances for cameras, alarms and sonars are invented but plausible. The user's own logs should replace them.

**Worth judging.** Lessons 11 (why the filter is right) and 30 (Gaussian processes) go furthest from the boat. Is the way back clear enough?

**Episode.** "Two wrong answers", 9 minutes, 6 chapters: two friends who disagree, evidence counted twice, a dark canal with five places of the same depth, silence as evidence, and why two sure friends put you in the lagoon. Speech recognition caught 77% of the words, with the misses mostly in very short lines. The friends, the canal and the two districts are illustrations, marked as such in `reviewNotes`.

## Unit 8, The Kalman filter

32 lessons, 452 minutes, 476 steps, 114 cards, 31 problems with full solutions, 28 reading chunks.

| Objective | Lesson | Tested by | Cards | Problem |
| --- | --- | --- | --- | --- |
| Run predict and update by hand, for one number | l1 | typed (number), cloze, predict (cycle), mcq, multi, match | 4 | m1-p83 |
| Work out the gain, and say what it means | l2 | typed (number), sort, predict (plot), mcq, predict (pilot), multi, typed | 4 | m1-p84 |
| Predict the gain a filter ends up with, from Q and R | l3 | typed (number), predict (plot), mcq, predict (pilot), multi | 4 | m1-p85 |
| Name the wrong setting from what the filter does | l4 | predict (pilot), typed (number), match, mcq | 4 | m1-p86 |
| Fuse sensors with different rates, and plan readings | l5 | typed (number), multi, predict (pilot), mcq, predict (schedule), order | 4 | m1-p87 |
| Choose state, Q and R for a new job, and code it | l6 | match, typed (number), predict (pilot), mcq, typed | 4 | m1-p88 |
| Explain how a filter estimates what nobody measured | l7 | mcq, predict (state), typed (number), predict (pilot), sort, multi, typed | 4 |  |
| Write F for a constant speed, a constant pull, and two axes | l8 | cloze, predict (multiply), typed (number), mcq, predict (blocks), sort, typed | 3 | m1-p89 |
| Predict a covariance with FPFᵀ + Q | l9 | typed (number), mcq, predict (multiply), predict (plot), multi, typed | 3 | m1-p90 |
| Build H and R, and read S | l10 | cloze, typed (number), mcq, predict (blocks), predict (gate), sort | 4 | m1-p91 |
| Run one full round with matrices by hand | l11 | match, cloze, typed (number), predict (state), mcq, multi, typed, order | 3 | m1-p92 |
| Write the five equations, in anybody's letters | l12 | match, order, sort, predict (pilot), mcq, typed, typed (number), predict (blocks) | 4 |  |
| Get the filter from two bells and a product | l13 | multi, typed (number), predict (springs), order, mcq, typed | 4 | m1-p93 |
| Get the gain by making the error smallest | l14 | typed (number), mcq, predict (plot), order, multi, typed | 4 | m1-p94 |
| Say under which conditions the filter is best, and among what | l15 | mcq, predict (plot), typed (number), sort, predict (pilot), match | 3 | m1-p95 |
| Work with the settled gain, and find its poles | l16 | typed (number), predict (plot), sort, mcq, typed | 4 | m1-p96 |
| Turn an unknown push into Q | l17 | cloze, typed (number), predict (state), predict (pilot), mcq, sort, typed | 3 | m1-p97 |
| Choose a Q that survives a new tick length | l18 | typed (number), predict (plot), cloze, mcq, match, typed | 3 | m1-p98 |
| Get R from a log or a data sheet, and repair coloured noise | l19 | typed (number), mcq, predict (pilot), sort, multi, typed | 4 | m1-p99 |
| Start a filter without a jump | l20 | typed (number), predict (pilot), cloze, mcq, sort | 3 | m1-p100 |
| Match the order of the filter to the motion | l21 | cloze, predict (pilot), typed (number), mcq, sort, match, typed | 3 | m1-p101 |
| Feed in commands, and estimate what is left | l22 | typed (number), match, cloze, predict (pilot), sort, typed | 4 | m1-p102 |
| Code the filter and test it | l23 | mcq, order, match, typed (number), sort, predict (pilot), typed | 3 | m1-p103 |
| Keep P healthy, and update without an inverse | l24 | typed (number), predict (plot), mcq, sort | 4 | m1-p104 |
| Read a filter's state of mind from P | l25 | typed (number), mcq, predict (cloud), predict (state), match | 3 | m1-p105 |
| Judge a filter by its surprises alone | l26 | typed (number), predict (plot), match, predict (pilot), order, mcq | 4 | m1-p106 |
| Judge a filter against a known truth | l27 | typed (number), predict (fleet), order, mcq, sort, predict (plot), typed | 3 | m1-p107 |
| Track a thrown ring, and test the prediction first | l28 | cloze, typed (number), predict (toss), sort, mcq | 3 | m1-p108 |
| Gate, count misses, start and end a track | l29 | typed (number), mcq, predict (suspects), predict (pilot), order | 4 | m1-p109 |
| Smooth a finished trip, or one a few ticks old | l30 | typed (number), cloze, predict (pilot), match, order, mcq, sort | 3 | m1-p110 |
| See a whole trip as one least-squares problem | l31 | typed (number), predict (springs), match, order, sort, typed | 3 | m1-p111 |
| Say when to carry the inverse of P instead | l32 | cloze, typed (number), predict (springs), mcq, sort, predict (meld), match | 4 | m1-p112 |

Problem m1-p113 designs the filter of a ferry from start to finish and uses lessons 6, 16, 17 and 26 together. Lessons 7 and 12 stay at “understand” and “remember”, so they have no problem of their own.

**Changed from the plan.** Ten lessons became thirty-two. The one-number filter got six, because everything after it is the same with matrices. The proof is given three ways (bells, springs, smallest error), and Q, R, the start and the order of the filter each got a lesson. Checking the filter from its own surprises, checking it on a thousand simulated trips, gates and tracks, and smoothing are lessons too, not footnotes.

**New in the app.** `pilot` (a filter follows a course, with every setting on a slider), `schedule` (choose when to read), `blocks` (the shapes of the matrices), `springs` (a whole trip as carts and springs), `toss` (where will the ring land?), `suspects` (which spot is the ferry?), `fleet` (fifty trips at once), and nine plot models.

**Numbers.** All 93 number answers and 276 further figures from the lessons and problems were worked out a second time by a separate script that shares no code with the app, several of them by simulation. Every puzzle was solved in the running app. The Python in lessons 6, 23, 24, 25, 27, 29 and in problem m1-p103 was read through but not run: there is no Python on this computer. The four rounds that lesson 23 prints were worked out by the script.

**Corrections to the books.** The reading guide asks about most of these.
- Labbe, the PDF: writes a spread where a variance belongs, and the other way round, in two places (p. 99, p. 207). Section 7.12 multiplies variances to get a link (p. 167). The fifth step on p. 139 leaves out the old position. The Joseph form on p. 179 is misprinted. The two signs for “before” and “after” are swapped on p. 186.
- Labbe, the current edition: an honest average of the squared error is about the number of states, not below it. A box gate lets in twice as much as the ellipse in three dimensions, not in five. The gate must be drawn with S, not with P.
- Barfoot, p. 79: “no other unbiased estimator can do better” needs the word linear.
- Thrun puts the filter in the 1950s. The paper is from 1960.

**Limits.** Sensor figures for cameras, radars and scales are invented but plausible. Drag, bends and several boats close together wait for unit 9.

**Worth judging.** Lessons 13 to 15 prove the same thing three times. Is that one time too many, or does each proof add something?

**Episode.** "Bet before you look", 9 minutes, 6 chapters: a generator's fuel tank whose needle and sums disagree, the gap over Falomo Bridge, the leak nobody measured, how the filter reached the Moon lander, and what surprises tell you. Speech recognition caught 82% of the words. The tank and the bridge are illustrations, marked as such in `reviewNotes`.

## Unit 9, Nonlinear fusion on the boat

39 lessons, 554 minutes, 498 steps, 153 cards, 40 problems with full solutions, 41 reading chunks.

| Objective | Lesson | Tested by | Cards | Problem |
| --- | --- | --- | --- | --- |
| Show what a bent rule does to a bell, and by how much a straight-line filter is off | l1 | sort, predict (bent), typed (number), mcq, cloze, typed | 4 | m1-p114 |
| Tell the most likely value from the average, and say which one a filter reports | l2 | typed (number), predict (plot), match, mcq, multi, typed, cloze | 4 | m1-p115 |
| Run an extended Kalman filter for one number | l3 | sort, typed (number), predict (bent), order, typed, mcq | 4 | m1-p116 |
| Write H for a distance, a bearing and a speed | l4 | typed (number), match, multi, predict (fix), mcq | 5 | m1-p117 |
| Run a whole update on a distance and a bearing | l5 | typed (number), mcq, predict (fix), order | 4 | m1-p118 |
| Predict a curved motion, with the noise where it really enters | l6 | typed (number), predict (fan), sort, cloze, mcq, typed | 4 | m1-p119 |
| Write the extended filter, and test its slopes against the bent rule | l7 | mcq, typed (number), order, multi, sort, typed | 3 | m1-p120 |
| Say beforehand when the straight line fails, and what helps | l8 | typed (number), predict (fix), mcq, match, multi | 4 | m1-p121 |
| Repeat the update until it stands on the top | l9 | cloze, typed (number), predict (plot), mcq, predict (fix), multi, typed | 4 | m1-p122 |
| Subtract and average angles without falling off the edge | l10 | typed (number), mcq, predict (helm), predict (dial), multi, cloze, typed | 4 | m1-p123 |
| Choose heading sensors by how each one fails | l11 | typed (number), predict (plot), sort, mcq, predict (helm), typed | 4 | m1-p124 |
| Calibrate a compass from one full turn | l12 | typed (number), predict (swing), multi, order, typed | 4 | m1-p125 |
| Put the gyro’s bias into the state | l13 | typed (number), predict (helm), mcq, sort, typed | 4 | m1-p126 |
| Check whether an extra unknown leaves a trace of its own | l14 | mcq, predict (plot), typed (number), sort, match, typed | 3 | m1-p127 |
| Choose state, inputs and readings for a real boat | l15 | sort, mcq, typed (number), match, multi, order, typed | 4 | m1-p128 |
| Run GNSS, compass and gyro together, through gaps and a turn past north | l16 | typed (number), predict (voyage), match, mcq, typed | 4 | m1-p129 |
| Correct for the antenna’s place and for late readings | l17 | typed (number), predict (voyage), mcq, sort, multi | 4 | m1-p130 |
| Send chosen points through a bend, for one number | l18 | typed (number), predict (bent), mcq, multi | 4 | m1-p131 |
| Place and weigh points for a whole covariance | l19 | typed (number), mcq, predict (ask), multi, cloze, typed | 4 | m1-p132 |
| Run a full round without a single slope | l20 | typed (number), order, multi, mcq, match | 4 | m1-p133 |
| Compare two filters fairly | l21 | predict (fix), sort, typed (number), mcq, typed | 4 | m1-p134 |
| Run predict and weigh with particles | l22 | match, typed (number), predict (swarm), mcq, multi, typed | 4 | m1-p135 |
| Resample, and count how many guesses still matter | l23 | typed (number), predict (comb), mcq, order | 4 | m1-p136 |
| Explain importance sampling, and get a weight from two curves | l24 | typed (number), mcq, predict (plot), sort | 4 | m1-p137 |
| Spot starvation and false certainty, and cure them | l25 | predict (swarm), typed (number), match, multi, typed | 4 | m1-p138 |
| Defend a choice of filter for a sensor set and a computer | l26 | sort, predict (plot), typed (number), match, mcq, multi, order, typed | 3 | m1-p139 |
| Match readings to landmarks, all together | l27 | sort, typed (number), predict (tags), multi | 4 | m1-p140 |
| Throw out wrong readings with RANSAC | l28 | order, predict (vote), typed (number), predict (plot), mcq, multi, typed | 4 | m1-p141 |
| Weigh a reading down by how far off it is | l29 | predict (plot), typed (number), predict (vote), match, mcq, typed | 4 | m1-p142 |
| Estimate R from a log, or while driving | l30 | typed (number), predict (plot), mcq, sort, multi, typed | 4 | m1-p143 |
| Explain why a filter needs special care with rotations | l31 | match, typed (number), predict (spin), mcq, typed | 4 | m1-p144 |
| Use the exponential map to shake and average rotations | l32 | typed (number), predict (dial), predict (spin), order, typed, match | 5 | m1-p145 |
| Push doubt through a rotation, and join two uncertain ones | l33 | typed (number), predict (spin), order, multi, typed | 3 | m1-p146 |
| Describe the doubt of a pose where it is a plain bell | l34 | typed (number), predict (fan), mcq, match, sort, typed | 3 | m1-p147 |
| Predict how fast an inertial sensor alone goes astray | l35 | order, typed (number), predict (plot), match, mcq, sort, typed | 4 | m1-p148 |
| Explain and lay out an error-state filter | l36 | sort, mcq, typed (number), predict (plot), multi, order, typed | 4 | m1-p149 |
| Lay two sets of points on top of each other | l37 | typed (number), predict (overlay), multi, mcq, typed | 4 | m1-p150 |
| Spread the error of a closed loop over the whole trip | l38 | typed (number), predict (relax), mcq, multi, typed | 4 | m1-p151 |
| Say which large problem is which, and why it can be solved at all | l39 | match, typed (number), predict (pattern), mcq, typed | 4 | m1-p152 |

Problem m1-p153 designs the whole filter of the trash robot, and uses the unit from end to end.

**Changed from the plan.** The unit grew to thirty-nine lessons, the largest so far. The boat’s own filter is built up one sensor at a time (heading, compass, gyro bias, GNSS, antenna arm, delay). Points and particles got three and five lessons. Everything that makes a filter honest got its own lesson: which buoy is it, let them vote, don’t believe the loud ones, learn the noise. The last nine lessons cover attitudes, inertial sensors, matching clouds and closing loops, since units 11 and 15 build on them.

**New in the app.** `bent` (a bell through a bent rule), `fix` (a place from distances and bearings), `ask` (chosen points against the ruler), `fan` (where many trips end), `dial` (averaging directions), `swing` (one full turn with a compass), `helm` (a heading filter), `voyage` (the boat’s whole filter on a trip), `swarm`, `comb`, `tags` (which buoy was that?), `vote`, `spin` (attitudes on a ball), `overlay` (one cloud onto another), `relax` (pull the loop shut), `pattern` (the almost empty table), and eleven plot models.

**Numbers.** All 107 number answers and 163 further figures from the lessons and problems were worked out a second time by a separate script that shares no code with the app. Every puzzle was solved in the running app. That turned up six chart puzzles whose side conditions (“keep the shake at 5 mm or more”) were shown but never checked. They are now, and a test fails if any puzzle has a condition that nothing reads. No unit that was already live had this fault. The Python in lessons 7, 10, 20, 23, 28 and 36 and in problem m1-p120 was read through but not run: there is no Python on this computer.

**Corrections to the books.**
- Labbe, the current edition, chapter 12: the formula for the average divides by N although the weights already sum to one. `residual_resample` uses a name that doesn’t exist in it, and forgets to multiply by N. The text takes an effective count of N for a collapsed swarm. It only says that all weights are equal.
- Labbe, the PDF: section 12.3 is a heading with one sentence. The lessons use the current edition there.

**Limits.** Sensor figures and trips are simulated, with invented but plausible noise. The test for “can it be found at all?” is shown by footprints here. The proper test comes in unit 10. Landmarks that are mapped along the way come in unit 11.

**Worth judging.** Lessons 31 to 34 are the most abstract ones of the module so far. Do the ball and the banana carry them, or do they need one more example from the boat?

**Episode.** "The wrong way round", 9 minutes, 6 chapters: halfway between 359° and 1°, a ruler on a football, asking a few places instead of one, four hundred boats that each think they’re the real one, and a canoe in front of a quay wall. Speech recognition caught 78% of the words, which is normal for these voices.

## Unit 10, State feedback and observers

34 lessons, 474 minutes, 460 steps, 118 cards, 34 problems with full solutions, 12 reading chunks.

| Objective | Lesson | Tested by | Cards | Problem |
| --- | --- | --- | --- | --- |
| Say which states a push can reach, and which it can hold | l1 | predict (dock), typed (number), sort, mcq, typed | 4 | m1-p154 |
| Test with B, AB, A²B whether a model can be steered | l2 | predict (kicks), typed (number), cloze, mcq, multi, typed | 4 | m1-p155 |
| Explain why a state is out of reach, and what helps | l3 | predict (loads), typed (number), mcq, match, multi, typed | 4 | m1-p156 |
| Rewrite a model so its own polynomial stands in the first row | l4 | typed (number), order, predict (kicks), mcq, multi, typed | 3 | m1-p157 |
| Compute the gains of a state feedback for poles you choose | l5 | typed (number), predict (plot), cloze, predict (crosses), mcq, multi, typed | 3 | m1-p158 |
| Work out the gain for the wish, also around a working point | l6 | typed (number), mcq, predict (plot), match, order, multi, typed | 3 | m1-p159 |
| Place poles for any reachable model, and say when it fails | l7 | typed (number), predict (crosses), mcq, sort, typed | 4 | m1-p160 |
| Turn a rise time and an overshoot into poles, and check the thrust | l8 | typed (number), predict (crosses), mcq, predict (plot), sort, order, multi, typed | 4 | m1-p161 |
| Place four poles: a quick pair and a slow pair | l9 | typed (number), predict (stand), mcq, sort, multi, typed | 3 | m1-p162 |
| Add an integral to a state feedback and choose its gains | l10 | typed (number), predict (plot), mcq, match, predict (crosses), typed | 4 | m1-p163 |
| Say which steady pushes an integral removes, and when it can’t be placed | l11 | sort, typed (number), mcq, multi, match, typed | 3 | m1-p164 |
| Find the cheapest gain for one number | l12 | mcq, typed (number), predict (plot), sort, multi, typed | 3 | m1-p165 |
| Derive the best gain, and say what it costs | l13 | mcq, cloze, typed (number), order, predict (plot), typed | 4 | m1-p166 |
| Choose the prices from the largest values you would accept | l14 | typed (number), predict (plot), match, mcq, typed | 3 | m1-p167 |
| Compute the best gain in code, for several motors at once | l15 | typed (number), mcq, predict (plot), typed, predict (bars), multi, order | 3 | m1-p168 |
| Test whether a set of sensors reveals the whole state | l16 | predict (plot), typed (number), sort, mcq, multi, typed | 4 | m1-p169 |
| Find what a sensor set cannot see, and the manoeuvre that shows it | l17 | predict (plot), match, sort, typed (number), mcq, multi, typed | 3 | m1-p170 |
| Turn a steering problem into a seeing problem, and back | l18 | match, typed (number), predict (kicks), mcq, cloze, order, typed | 3 | m1-p171 |
| Design an observer for poles you choose | l19 | predict (ghost), cloze, typed (number), order, mcq, multi, typed | 4 | m1-p172 |
| Weigh a quick observer against a noisy one | l20 | typed (number), predict (ghost), predict (plot), sort, mcq, multi, typed | 3 | m1-p173 |
| Combine an observer with a state feedback, and say why both can be designed alone | l21 | mcq, cloze, typed (number), predict (ghost), match, multi | 3 | m1-p174 |
| Sort the states of a system by what reaches them and what sees them | l22 | sort, predict (parts), typed (number), mcq, match, multi, typed | 3 | m1-p175 |
| Say what can go wrong with feedback from an estimate, and test for it | l23 | predict (plot), typed (number), cloze, mcq, sort, typed | 3 | m1-p176 |
| Compute an observer gain from the noise | l24 | match, typed (number), predict (plot), mcq, order, multi, typed | 4 | m1-p177 |
| State exactly when the gain settles, and when the error stays bounded | l25 | predict (plot), typed (number), mcq, sort, multi, typed | 3 | m1-p178 |
| Join the best gain and the best observer, and judge a second sensor | l26 | sort, typed (number), predict (plot), mcq, multi, match, typed | 3 | m1-p179 |
| Split a controller into a plan and a correction | l27 | predict (plot), cloze, typed (number), sort, match, mcq, multi, typed | 4 | m1-p180 |
| Compute states and orders from a planned path | l28 | typed (number), predict (lane), sort, mcq, typed | 4 | m1-p181 |
| Estimate a steady push or a swell, and cancel it | l29 | typed (number), predict (ghost), predict (plot), match, multi, typed | 4 | m1-p182 |
| Schedule gains with speed, and say where that ends | l30 | typed (number), predict (plot), mcq, order, sort, multi, typed | 4 | m1-p183 |
| Write observer and feedback as a loop that runs on time | l31 | order, mcq, predict (plot), typed (number), match, multi, typed | 4 | m1-p184 |
| Cancel a push that you can measure | l32 | typed (number), predict (plot), sort, mcq, multi, typed | 3 | m1-p185 |
| Say when a model can’t be inverted, and what to do instead | l33 | typed (number), match, predict (plot), mcq, typed | 4 | m1-p186 |
| Design, test and defend a whole controller | l34 | typed (number), predict (plot), order, match, multi, typed | 3 | m1-p187 |

Problem m1-p187 designs a whole heading autopilot, and uses the unit from end to end.

**Changed from the plan.** The unit grew to thirty-four lessons. Reachable and observable got pictures you can move (kicks, two loads on a trolley, dots without a boat) before the matrices. The best gain is derived twice, once by completing the square and once tick by tick. What the separation principle doesn’t promise got its own lesson, since a boat with delays meets it at once. Flat outputs, scheduled gains, feedforward and the exact inverse are here instead of in unit 12, because the controller in code needs them.

**New in the app.** `dock` (stop a gliding boat with a few pushes), `kicks` (which arrows a machine gives you), `loads` (two loads on one trolley), `crosses` (drag the poles, see answer and order), `stand` (a robot on two wheels that must not fall), `ghost` (a copy that listens, next to the real boat), `parts` (wires to and from hidden states), `lane` (read the order off the path), and twenty-one plot models.

**Numbers.** All 82 number answers and 182 further figures from the lessons and problems were worked out a second time by a separate script that shares no code with the app. That check showed that the chart for a late rudder took steps that were too long (18.7% overshoot where 17.7% is right). It takes shorter ones now. Every puzzle was solved in the running app. That showed two more faults, both corrected: a very slow boat that was just passing the wish counted as one that had stopped there, and one puzzle had a single slider position as its answer. The Python in lessons 7, 15, 18, 23 and 31 and in problem m1-p184 was read through but not run: there is no Python on this computer.

**Corrections to the book** (*Feedback Systems*, second edition)
- Page 8-31, the control program: the last line updates the estimate with `A*x`. It has to be `A*xhat`.
- Page 8-22, LQG control: the gain is printed as K = SBQ_u⁻¹. The dimensions only fit Q_u⁻¹BᵀS, which is what page 7-29 has.
- Figures 12.15 and 12.16: the text and the curves need ω = 5 in the third column, the captions say 0.5.
- Page 7-24, the balancing robot: the slow poles are printed as −0.18 ± 0.18j, which gives ω₀ = 0.25. The text next to it speaks of a frequency of 1. The reading guide asks the learner to work this out.

**Limits.** All boats, currents and gusts are simulated with plausible, invented numbers. The robot on two wheels has invented figures too. Loops that stay safe with a wrong model (robust design) are only touched.

**Worth judging.** Lessons 13 and 14 carry the Riccati equation. Is one worked line per step enough there, or would a second worked example help?

**Episode.** "A guess at the helm", 8 minutes, 6 chapters: a broom on the palm of your hand, what a mistake is worth to you, a football match on the radio as a picture of the observer, why you may steer by a guess, and what no proof promises. Speech recognition caught 81% of the words. The broom and the football are illustrations, marked as such in `reviewNotes`.

## Unit 11, Where am I? Localisation and maps

41 lessons, 525 minutes, 534 steps, 128 cards, 41 problems with full solutions, 30 reading chunks.

| Objective | Lesson | Tested by | Cards | Problem |
| --- | --- | --- | --- | --- |
| Say what a motion model is, and why its noise should be too large | l1 | typed, predict (wobble), multi, sort, mcq, typed (number), match | 3 | m1-p188 |
| Sample where a boat may be after a noisy order | l2 | typed (number), predict (wobble), match, typed, mcq | 3 | m1-p189 |
| Judge a move by the order it would have needed | l3 | sort, typed (number), predict (wobble), mcq | 3 | m1-p190 |
| Take a piece of log apart and sample with it | l4 | typed (number), predict (wobble), order, mcq | 4 | m1-p191 |
| Bring the map into the motion model | l5 | typed (number), predict (wobble), multi, mcq, typed | 3 | m1-p192 |
| Tell forward from inverse sensor models | l6 | sort, predict (scan), match, typed (number), mcq, typed | 3 | m1-p193 |
| Break a range reading into its four causes | l7 | match, sort, predict (causes), typed (number), mcq, multi, typed | 3 | m1-p194 |
| Fit a sensor model to a log | l8 | typed (number), order, predict (causes), mcq, typed | 3 | m1-p195 |
| Score a sweep without getting too sure | l9 | predict (scan), typed (number), multi, predict (plot), sort, typed | 3 | m1-p196 |
| Score a sweep with a likelihood field | l10 | typed (number), predict (scan), sort, mcq, order, typed | 3 | m1-p197 |
| Match a small map to a large one | l11 | mcq, predict (stamp), typed (number), multi, typed | 3 | m1-p198 |
| Turn a sighting of a landmark into poses | l12 | typed (number), predict (ring), mcq, sort, typed | 3 | m1-p199 |
| Classify a localisation problem | l13 | mcq, sort, predict (gates), match, multi, typed | 3 | m1-p200 |
| Follow the belief of a Markov localiser by hand | l14 | typed (number), predict (gates), sort, mcq, typed | 3 | m1-p201 |
| Choose the size of the squares and count the work | l15 | typed (number), predict (plot), mcq, multi | 3 | m1-p202 |
| Localise with an EKF, landmark by landmark | l16 | typed (number), predict (fix), mcq, sort, typed | 3 | m1-p203 |
| Match landmarks by surprise, and know when not to | l17 | typed (number), predict (gate), order, predict (tags), multi, mcq, typed | 3 | m1-p204 |
| Carry several hypotheses until the readings decide | l18 | typed (number), predict (stories), mcq, multi, match, typed | 3 | m1-p205 |
| Run Monte Carlo localisation | l19 | order, predict (harbour), typed (number), mcq, multi, typed | 3 | m1-p206 |
| Choose the number of particles | l20 | typed (number), predict (plot), sort, multi, typed | 3 | m1-p207 |
| Explain why a sharp sensor can kill the swarm | l21 | typed (number), predict (harbour), match, mcq, multi, typed | 3 | m1-p208 |
| Detect a wrong belief and recover from it | l22 | predict (harbour), typed (number), mcq, predict (plot), multi, typed | 3 | m1-p209 |
| Leave out readings that somebody stood in the way of | l23 | typed, typed (number), predict (plot), mcq, sort | 3 | m1-p210 |
| Choose and test a localisation method | l24 | match, mcq, typed (number), order, multi, typed | 3 | m1-p211 |
| Update a grid map in log odds | l25 | mcq, typed (number), typed, predict (gridmap), sort | 3 | m1-p212 |
| Use and learn an inverse sensor model | l26 | sort, predict (plot), typed (number), mcq, predict (gridmap), order, typed | 3 | m1-p213 |
| Say what is lost when squares are treated one by one | l27 | typed (number), predict (hatch), mcq, sort, multi, typed | 3 | m1-p214 |
| Join maps of sensors that see different things | l28 | typed (number), predict (plot), sort, mcq, typed | 3 | m1-p215 |
| Give the squares of a map a speed | l29 | typed (number), predict (plot), mcq, sort, typed | 3 | m1-p216 |
| Compare grids with maps of places | l30 | typed (number), predict (places), order, typed, sort, match | 3 | m1-p217 |
| Explain why mapping and localising must be solved together | l31 | mcq, predict (slam), typed (number), sort, match, typed | 3 | m1-p218 |
| Work out EKF SLAM on a line by hand | l32 | typed (number), sort, predict (posts), mcq, typed | 3 | m1-p219 |
| Say what a closed loop does to boat and map | l33 | predict (slam), order, mcq, typed (number), multi, typed | 3 | m1-p220 |
| Keep a landmark map free of ghosts and twins | l34 | typed, predict (slam), typed (number), predict (plot), mcq, sort, multi | 3 | m1-p221 |
| Solve a small map as a net of springs | l35 | typed (number), predict (web), mcq, sort, typed | 3 | m1-p222 |
| Explain what an online filter loses by forgetting poses | l36 | predict (web), typed (number), mcq, match, multi, typed | 3 | m1-p223 |
| Describe EM mapping, step-by-step mapping and closing a ring | l37 | order, typed (number), mcq, predict (relax), match, typed | 3 | m1-p224 |
| Turn a belief and a price list into a decision | l38 | typed (number), match, predict (plot), multi, typed | 4 | m1-p225 |
| Work out a policy by value iteration | l39 | sort, typed (number), order, predict (policy), typed | 4 | m1-p226 |
| Work out what a look is worth before taking it | l40 | typed (number), predict (plot), multi, match, typed | 4 | m1-p227 |
| Plan a way that keeps the doubt small | l41 | typed (number), predict (coast), predict (plot), mcq, sort, match, typed | 4 | m1-p228 |

**Changed from the plan.** The unit grew to forty-one lessons. The sensor for distances got four lessons (one reading, four reasons, fitted to a log, a whole sweep), because everything after them rests on it. Losing her way has its own lessons: being carried off, people in the way, a sensor that is too good. SLAM comes in seven small steps, first with three numbers on a line, so that the ties between boat and posts can be worked out by hand. The last four lessons make decisions out of beliefs: what a mistake costs, a plan for every place, looking before going, and the longer way that is safer.

**New in the app.** Sixteen diagrams: `wobble` (a shaken order and the cloud it leaves), `causes` (four reasons for one reading), `scan` (find the place that fits a sweep), `stamp` (lay the small map on the big one), `ring` (where may you be, if you see one mast), `gates` (a quay with three gates, belief by belief), `stories` (several bells at once), `harbour` (a swarm that finds itself, and gets carried off), `gridmap` (draw a map from sweeps), `hatch` (the door that a sonar closes), `posts` (pairs of lights and spots), `slam` (a round trip without a map), `web` (pins and springs, taken out one by one), `policy` (values and arrows on squares), `coast` (a way along the lights), `places` (rooms and roads), and twelve plot models.

**Numbers.** All 100 number answers and 185 further figures from the lessons and problems were worked out a second time by a separate script that shares no code with the app; nothing had to be changed. Every puzzle was solved in the running app. That showed one fault: finding a boat that was carried off depended so much on the moment she was taken that a learner could have waited in vain. It now has more guesses and dice that work whenever she’s taken, and the text gives figures from twenty sets of dice. The Python in lesson 2 was read through but not run: there is no Python on this computer.

**Corrections to the book.** This copy of *Probabilistic Robotics* is an early draft. Each of these was checked on the page itself, not only in the extracted text, which garbles some formulas. The reading guide points to most of them.
- Table 5.4: the sampler is said to take a variance b, but multiplies by b/6. Twelve draws between −1 and 1 have the variance 4, so √b/2 is right. The product of two draws below it isn’t triangular.
- Table 6.2 and equations (6.28), (6.29): the shares leave out the weights of the four parts. Lesson 8 puts them in.
- Page 151: the ring round a landmark has the range as its **radius**, not its diameter.
- Equation (7.15): all four slopes with respect to the place have the wrong sign. In table 7.2, line 11, two of the four do, and the last entry has to be −q, as the whole table is divided by q.
- Table 7.2, lines 12 to 15: the gains of all landmarks come from the same forecast and are then added up. Two readings that say the same then move the robot too far. Lesson 16 takes the landmarks one after the other.
- Equation (7.29): argmax should be argmin.
- Table 8.4, line 4: adds up “hit”; equation (8.10) needs “short”.
- Table 9.2, line 8: compares the square with the largest range; it has to be the reading.
- Equation (9.8): calls the plain probability the log odds form.
- Equations (16.15), (16.16): put in the second state’s probability and the sum of both, instead of the first’s and the second’s. So the value for the second step comes out too small: at p₁ = 0 it’s 38.88, not 7.776.

The corrections listed for units 5 to 10 were looked up on the pages as well. The wording for figure 5.9 in unit 5 was wrong, and is put right above. For Labbe’s book this was only done properly in December 2026, page by page. Two claims didn’t hold: page 168 is right (the extracted text had lost a root sign), and no sign of a residual is turned round. Two questions in the reading guide asked about these mistakes that don’t exist; they’re replaced.

**Limits.** Harbours, sensors and trips are simulated, with invented but plausible figures. Three-dimensional maps and SLAM with cameras are only touched; unit 15 comes back to depth from pictures. Chapters 12 and 13 of the book are in overview.

**Worth judging.** Lessons 31 to 36 build up SLAM from one line to a net of springs. Is the step from the table (lesson 32) to the springs (lesson 35) small enough?

**Episode.** "Lost, and drawing a map", 9 minutes, 6 chapters: a boat that wakes up in the wrong harbour, a swarm that needs strangers, drawing a map of a market you’ve never seen, the red shop that repairs everything, two red shops that ruin everything, and the way along the wall. Speech recognition caught 80% of the words. The market, its shops and the bus stop are illustrations, marked as such in `reviewNotes`.

## Unit 12, Guidance, navigation and control at sea

39 lessons, 542 minutes, 485 steps, 130 cards, 39 problems with full solutions, 17 reading chunks.

| Objective | Lesson | Tested by | Cards | Problem |
| --- | --- | --- | --- | --- |
| Split a boat’s job into guidance, navigation and control, and pick the freedoms that matter | l1 | sort, predict (follow), match, multi, typed (number), mcq, typed | 3 | m1-p229 |
| Explain added mass and predict the slower start it causes | l2 | typed (number), predict (plot), match, multi, mcq | 3 | m1-p230 |
| Work out a top speed from linear and quadratic drag | l3 | typed (number), predict (plot), cloze, match, mcq | 4 | m1-p231 |
| Scale a model test to full size with the Froude number | l4 | typed (number), predict (plot), match, mcq | 4 | m1-p232 |
| Explain the Munk moment and read a three-freedom model | l5 | typed (number), predict (slant), match, mcq, sort, typed | 3 | m1-p233 |
| Judge straight-line stability from four coefficients | l6 | predict (slant), typed (number), mcq, multi | 4 | m1-p234 |
| Predict a turn from K and T | l7 | typed (number), predict (plot), match, mcq | 3 | m1-p235 |
| Say when the second-order model is needed, and scale K and T with speed | l8 | typed (number), predict (plot), mcq, multi, typed | 4 | m1-p236 |
| Describe the phases of a turn, the drift angle and the pivot point | l9 | typed (number), predict (circle), mcq, order | 3 | m1-p237 |
| Read a turning circle and plan the room for a turn | l10 | match, predict (circle), typed (number), mcq | 4 | m1-p238 |
| Fit K and T to a turning test from your logs | l11 | typed (number), predict (plot), mcq, multi | 3 | m1-p239 |
| Run a zigzag test and read overshoot, K and T from it | l12 | predict (plot), match, typed (number), mcq, typed | 3 | m1-p240 |
| Diagnose an unsteady boat with a pull-out and a spiral test | l13 | predict (plot), typed (number), mcq, match, typed | 3 | m1-p241 |
| Choose heading gains from K, T and the largest rudder order | l14 | typed (number), predict (plot), sort, mcq, typed | 3 | m1-p242 |
| Predict what angle and rate limits do to a heading loop | l15 | typed (number), predict (plot), mcq, multi | 4 | m1-p243 |
| Shape a heading command the boat can follow | l16 | typed (number), predict (plot), mcq, multi | 3 | m1-p244 |
| Add feedforward for the turn and for the wind | l17 | typed (number), predict (plot), mcq, match, typed | 4 | m1-p245 |
| Compute along-track and cross-track error by a rotation | l18 | typed (number), predict (aim), match, mcq, multi, typed | 3 | m1-p246 |
| Compute the desired course from cross-track error and lookahead | l19 | typed (number), cloze, predict (aim), predict (follow), mcq | 3 | m1-p247 |
| Choose a lookahead distance that fits the autopilot | l20 | typed (number), predict (plot), predict (follow), sort, mcq, typed | 3 | m1-p248 |
| Choose a switching distance from speed and turning radius | l21 | typed (number), predict (plot), predict (follow), mcq, typed, order | 3 | m1-p249 |
| Find the shortest path with a limited turning radius, and say what it asks of the boat | l22 | match, predict (curves), typed (number), mcq, multi, typed | 3 | m1-p250 |
| Find the heading that holds a course in a current | l23 | typed (number), predict (drift), mcq, sort, typed | 3 | m1-p251 |
| Explain the steady offset a current causes and remove it with an integral | l24 | typed (number), predict (follow), cloze, mcq, multi, typed | 4 | m1-p252 |
| Estimate the crab angle on the way, and compare it with the integral | l25 | typed (number), predict (follow), mcq, match, typed | 4 | m1-p253 |
| Choose a law for meeting a moving target | l26 | typed (number), predict (chase), mcq, multi, typed | 3 | m1-p254 |
| Compute thrust, torque and efficiency from a propeller’s curves | l27 | mcq, typed (number), predict (plot), multi | 4 | m1-p255 |
| Correct for wake and suction, and turn a wished thrust into a motor order | l28 | typed (number), match, mcq, predict (plot), typed | 3 | m1-p256 |
| Turn a surge force and a yaw moment into two thruster commands | l29 | typed (number), predict (share), order, mcq, typed | 3 | m1-p257 |
| Share a load among many thrusters with weights | l30 | sort, predict (share), typed (number), mcq, typed | 3 | m1-p258 |
| Compute wind forces and moment on a hull | l31 | typed (number), predict (plot), mcq, sort, typed | 3 | m1-p259 |
| Read a wave spectrum and make a sea from it | l32 | typed (number), predict (plot), match, mcq, typed | 4 | m1-p260 |
| Compute the encounter frequency from speed and direction | l33 | typed (number), predict (crests), sort, predict (plot), multi, typed | 3 | m1-p261 |
| Say which motion to correct and choose a filter for the rest | l34 | sort, predict (plot), typed (number), mcq, match, typed | 4 | m1-p262 |
| Choose heading sensors for a budget | l35 | sort, typed (number), predict (plot), mcq, match, typed | 3 | m1-p263 |
| Plan for sensor dropouts and false signals | l36 | sort, typed (number), predict (plot), mcq, order, multi, typed | 3 | m1-p264 |
| Simulate a boat with speeds relative to the water | l37 | typed (number), predict (plot), cloze, mcq, predict (follow), multi, typed | 3 | m1-p265 |
| Run guidance, control and allocation on a simulated Otter | l38 | order, mcq, typed (number), predict (follow), match | 3 | m1-p266 |
| Test a guidance system in simulation before it goes on the water | l39 | sort, predict (follow), typed (number), order, mcq | 4 | m1-p267 |

**Changed from the plan.** The unit grew from twelve lessons to thirty-nine. It has no book of its own, so it rests on Fossen’s slides and on the free course notes of Triantafyllou and Hover (MIT OpenCourseWare), which weren’t in the plan and are now in the library. One small boat runs through all the lessons: 50 kg, two motors, 1.5 m/s. New against the plan: model tests, straight-line stability, the wrong way at the start of a turn, the pull-out and spiral tests, limits of a rudder, the shortest way with a tightest circle, adaptive guidance, meeting a drifting target, propellers, more motors than wishes, wave spectra, sensor gaps and false signals, and a hundred trips with surprises.

**New in the app.** Nine diagrams: `follow` (she drives a route by a guidance law, once or a hundred times), `circle` (a turn seen from above, with the sweep of her stern), `slant` (a hull at an angle to the water), `aim` (drag the boat beside a leg), `drift` (heading, current, course), `curves` (the shortest ways with a tightest circle), `chase` (three laws for a drifting target), `share` (what two motors can do together), `crests` (how often she meets a wave), and twenty-two plot models.

**Numbers.** All 97 number answers and 107 further figures were worked out a second time by a separate script that shares no code with the app, the guidance laws with its own small simulation. They agree; two answers got one more decimal. Every problem was gone through by hand. Every puzzle was solved in the running app. That showed two faults, now repaired: the picture with a hundred trips only drove forty, and the propeller puzzle had a single solution. The Python in the eight lessons that show some was read through but not run: there is no Python on this computer.

**Slips in the sources**, each looked up on the page itself. The reading guide points to both.
- Triantafyllou and Hover, equation (59), p. 18: a minus stands before (N_r − m x_G U) r. Equation (60) has it right, with a plus.
- Fossen’s slides, chapter 12, slide 15: the text speaks of a step r = 1, the graph and its caption show r = 10.

**Limits.** The boat’s numbers are invented but plausible. No measured current for the Lagos lagoon was found, so the lessons say “assume”. Fossen’s slides state no licence: they are paraphrased and credited, nothing of them is in the app. Three-dimensional guidance, towing, sliding mode and backstepping are only named.

**Worth judging.** Lessons 19 to 25 go from “aim at a point ahead” to a law that learns the drift. Lesson 25 is the steepest step. Is the picture enough, or does it need one more worked example?

**Episode.** "Pointing isn’t going", 9 minutes, 6 chapters: straight at the light and still in a curve, the front wheel of a bicycle, the gap that stays, the stern that swings into the wall, waves you leave alone, and a hundred trips. Speech recognition caught 78% of the words. The canoe, the bicycle and the bus are illustrations, marked as such in `reviewNotes`.

## Unit 13, Rules of the road

37 lessons, 511 minutes, 449 steps, 119 cards, 37 problems with full solutions, 13 reading chunks.

| Objective | Lesson | Tested by | Cards | Problem |
| --- | --- | --- | --- | --- |
| Say which rules apply where, and use the rules’ own words | l1 | predict (conn), mcq, sort, cloze, multi, typed, match | 4 | m1-p268 |
| Work out how far a camera sees a boat, and what Rule 5 asks for besides | l2 | multi, typed (number), predict (plot), order, mcq | 3 | m1-p269 |
| Choose a speed from stopping distance, sight and closing speed | l3 | mcq, typed (number), predict (plot), multi, cloze | 3 | m1-p270 |
| Use the constant-bearing test | l4 | predict (meet), cloze, typed (number), mcq, typed | 3 | m1-p271 |
| Compute time and distance of the closest approach by hand | l5 | typed (number), predict (meet), mcq, order, multi, match | 4 | m1-p272 |
| Say how slowly a bearing changes when she’ll pass close | l6 | typed (number), predict (plot), mcq, predict (meet), sort, cloze | 3 | m1-p273 |
| Put a doubt on the closest distance and act on it | l7 | typed (number), cloze, predict (plot), mcq, sort, typed | 3 | m1-p274 |
| Judge whether a manoeuvre is early, large and clear enough | l8 | match, predict (plot), typed (number), mcq, order | 3 | m1-p275 |
| Choose between course and speed for a given meeting | l9 | predict (plot), sort, predict (meet), typed (number), mcq, multi, typed | 3 | m1-p276 |
| Apply “shall not impede” in a channel | l10 | mcq, typed (number), predict (meet), multi, sort, typed | 3 | m1-p277 |
| Follow Rule 9 in a narrow channel | l11 | multi, typed (number), predict (meet), mcq, order, cloze | 3 | m1-p278 |
| Cross a traffic lane with the right heading | l12 | mcq, predict (plot), typed (number), predict (meet), sort | 3 | m1-p279 |
| Name what Nigeria’s inland rules add and change | l13 | sort, predict (conn), match, typed, multi, mcq, typed (number) | 4 | m1-p280 |
| Tell overtaking from crossing and act on it | l14 | predict (sector), typed (number), mcq, predict (meet), sort, typed | 3 | m1-p281 |
| Recognise a head-on meeting and act on it | l15 | predict (meet), mcq, predict (sector), sort, typed (number), cloze | 3 | m1-p282 |
| Decide who gives way when courses cross, and how | l16 | predict (meet), multi, typed (number), predict (sector), order, typed | 3 | m1-p283 |
| Read a vessel’s course off her lights | l17 | predict (navlights), match, typed (number), mcq, multi | 4 | m1-p284 |
| Name vessels by their lights and shapes | l18 | predict (navlights), match, sort, mcq, cloze, typed | 4 | m1-p285 |
| Write a classifier for two-vessel encounters | l19 | mcq, typed (number), predict (sector), order, sort, typed | 3 | m1-p286 |
| Decide when the stand-on vessel may and must act | l20 | mcq, predict (meet), typed (number), order, multi, cloze, typed | 3 | m1-p287 |
| Find the decisions that led to a collision | l21 | typed (number), predict (meet), match, order, sort, typed | 3 | m1-p288 |
| Give and understand sound signals | l22 | predict (horn), match, typed (number), sort, mcq, typed | 4 | m1-p289 |
| Order vessels by Rule 18 and settle two sails by Rule 12 | l23 | order, predict (conn), multi, mcq, sort, typed, typed (number) | 3 | m1-p290 |
| Apply Rule 19 when vessels are not in sight of one another | l24 | sort, predict (conn), typed (number), predict (horn), mcq, typed | 4 | m1-p291 |
| Build a velocity obstacle and use it | l25 | typed (number), predict (cone), order, sort, mcq, typed | 3 | m1-p292 |
| Cut a velocity obstacle off in time | l26 | predict (cone), typed (number), sort, mcq, typed | 3 | m1-p293 |
| Turn the encounter classes into forbidden velocities | l27 | typed (number), predict (cone), match, mcq, sort, typed | 3 | m1-p294 |
| Widen a velocity obstacle for what isn’t known | l28 | typed (number), predict (cone), sort, mcq, typed | 3 | m1-p295 |
| Add hysteresis to a rule selector | l29 | predict (plot), typed (number), match, mcq, sort, typed | 3 | m1-p296 |
| Search a grid of velocities with hard limits and a price | l30 | typed (number), multi, predict (cone), order, mcq, typed | 3 | m1-p297 |
| Handle several vessels, and notice when no way is left | l31 | predict (cone), typed (number), order, sort, mcq, typed | 3 | m1-p298 |
| Compare whole plans instead of velocities | l32 | predict (fanout), typed (number), match, sort, mcq, typed | 3 | m1-p299 |
| Test an avoidance program over all encounters | l33 | predict (trials), typed (number), match, predict (plot), sort, typed | 3 | m1-p300 |
| Name what the research covers and what is open | l34 | order, typed (number), multi, match, sort, mcq, typed | 3 | m1-p301 |
| Judge a claim that a system follows the rules | l35 | sort, mcq, typed (number), order, typed | 3 | m1-p302 |
| Say what the law asks of an uncrewed boat, and what it doesn’t say | l36 | cloze, match, multi, sort, mcq, typed | 4 | m1-p303 |
| Decide the action in mixed encounters | l37 | order, predict (conn), typed (number), match, sort, typed | 3 | m1-p304 |

**Changed from the plan.** The unit grew from nine lessons to thirty-seven. None of the course books covers it, so it rests on six free sources that are now in the library: the navigation rules themselves (US Coast Pilot 4, appendix A, 2026; the lessons use the international text), NIWA’s regulations of 2023 for Nigeria’s inland waterways, the paper of the JPL group on velocity obstacles, a survey of 48 methods, the US accident report on the destroyer Fitzgerald, and the IMO’s code for autonomous ships of May 2026. New against the plan: how far a camera sees, a safe speed in numbers, closest approach by hand, doubt in metres, lights and shapes, sounds, fog, an accident minute by minute, sticking to a decision, several vessels, 400 meetings on one chart, what “compliant” can mean, and who’s responsible for an empty boat.

**New in the app.** Eight diagrams: `meet` (two vessels and a film of what happens), `sector` (drag her round and see which rule it is), `navlights` (what she shows by night and day), `horn` (give the signal), `cone` (velocities that end in a crash, with the side the rules forbid), `fanout` (39 plans driven ahead and priced), `trials` (400 meetings on a chart), `conn` (decide, then watch), and eleven plot models. Large maps got a coarser grid.

**Numbers.** All 53 number answers and 178 further figures were worked out a second time by a separate script that shares no code with the app. 93 settings of the encounter pictures were driven again with a second simulation: the closest distance differed by 0.35 m at most. That check changed three texts: the table of early turns now says that the turn itself takes no time, and two passing distances were corrected. Every puzzle was solved in the running app, each round of meetings and each horn signal included. The Python in lessons 5 to 31 was read through but not run: there is no Python on this computer.

**Sources.** The rules, the accident report, NIWA’s regulations and the code for autonomous ships were read in the original where lessons use them. Of the Norwegian group’s sea trials (Kufoalor et al. 2020) only the abstract was open, and the lessons claim no more than it says.

**Limits.** This is no legal advice, and the lessons say so. NIWA’s text was read, not discussed with anybody there; whether a boat without people counts as a small craft at all is an open question that goes to NIWA and NIMASA. (The first version of the lessons also sent learners to LASWA. That was corrected in December 2026: by the Supreme Court’s judgment NIWA v. LASWA of 5 January 2024, read in press reports, licences on inland waterways are for NIWA alone.) The rebuilt accident is a simplification from courses and speeds in the report. The numbers for “early”, “large” and “safe” are choices for a small slow boat and are marked as such.

**Worth judging.** Lessons 25 to 31 build the avoider step by step in the plane of velocities. Is the step from the map to that plane (lesson 25) gentle enough? And is lesson 13 what you meet on the lagoon in practice?

**Episode.** "The light that doesn’t move", 10 minutes, 6 chapters: a bearing that stays the same, two people dancing in a corridor, eight minutes off Japan, the ship that was in the right, a map of the speeds you could choose, and four hundred meetings. Speech recognition caught 80% of the words. The corridor and the car behind the windscreen post are illustrations, marked as such in `reviewNotes`; the account of the collision follows the accident report.

## Unit 14, Machine learning that holds up

62 lessons, 728 minutes, 702 steps, 198 cards, 45 problems with full solutions, 18 reading chunks.

| Objective | Lesson | Tested by | Cards | Problem |
| --- | --- | --- | --- | --- |
| Say when a rule is better learned than written, and name task, measure and experience | l1 | predict (cuts), match, cloze, sort, typed, multi | 3 | m1-p305 |
| Match a problem to supervised, unsupervised, self-supervised or reinforcement learning | l2 | sort, predict (huddle), mcq, match, typed, multi | 4 | m1-p305 |
| Choose between learning once and learning on, and set a learning rate | l3 | mcq, predict (plot), typed (number), sort, typed | 3 | m1-p306 |
| Forecast with nearest neighbours by hand, and compare them with a fitted model | l4 | predict (verdict), typed (number), sort, mcq, order | 3 | m1-p307 |
| Name what’s wrong with a set of examples and how to repair it | l5 | predict (verdict), mcq, sort, cloze, typed | 4 | m1-p308 |
| Tell overfitting from underfitting by two numbers and choose the remedy | l6 | predict (plot), typed, sort, cloze, mcq | 4 | m1-p309 |
| Split data into three piles without twins | l7 | typed (number), order, predict (piles), mcq, multi, typed | 3 | m1-p312 |
| Tell learning by heart from another world with a fourth pile | l8 | predict (verdict), match, mcq, typed, sort | 3 | m1-p309 |
| Turn a wish into a task, a baseline and a measure | l9 | mcq, predict (bars), typed (number), order, match, typed, multi | 3 | m1-p310 |
| Compute MAE and RMSE and choose between them | l10 | typed (number), predict (plot), sort, mcq, typed, multi | 3 | m1-p311 |
| Take a first look, then draw a stratified test set | l11 | mcq, typed, predict (plot), typed (number), match, cloze | 4 | m1-p308 |
| Read correlations and plots, and combine features | l12 | predict (plot), cloze, sort, typed (number), mcq, multi | 3 | m1-p313 |
| Fill holes and turn words into numbers | l13 | typed (number), mcq, typed, sort, cloze, match, multi | 4 | m1-p348 |
| Scale features and bend long tails | l14 | predict (verdict), typed (number), mcq, sort, predict (plot) | 4 | m1-p314 |
| Find leaks and build a pipeline that can’t leak | l15 | sort, predict (plot), mcq, order, match, typed, multi | 4 | m1-p312 |
| Compare models by cross-validation, with average and spread | l16 | typed (number), predict (folds), mcq, multi, cloze | 3 | m1-p315 |
| Plan a search over settings: grid, random, halving | l17 | typed (number), predict (plot), mcq, match, typed, multi | 3 | m1-p316 |
| Test once and report the result with its interval | l18 | mcq, predict (plot), typed (number), sort, typed | 3 | m1-p317 |
| Plan how a model is launched, watched and trained anew | l19 | predict (plot), sort, typed, order, multi | 3 | m1-p317 |
| Fill in a confusion matrix and unmask accuracy | l20 | typed (number), predict (cutoff), match, sort, mcq, typed | 3 | m1-p318 |
| Compute precision, recall and F1, and say which one matters | l21 | typed (number), predict (cutoff), sort, mcq, multi | 4 | m1-p318 |
| Choose a threshold from the cost of each mistake | l22 | predict (cutoff), typed (number), sort, predict (plot), typed, mcq | 3 | m1-p319 |
| Read a ROC curve and say when it flatters | l23 | typed (number), predict (plot), sort, mcq | 3 | m1-p320 |
| Check whether a stated chance is honest, and correct it | l24 | typed (number), predict (plot), mcq, sort, cloze, typed | 3 | m1-p321 |
| Read a table with many kinds and act on it | l25 | typed (number), predict (mixups), match, sort, typed | 3 | m1-p322 |
| Tell multiclass, multilabel and multioutput apart, and choose the average | l26 | sort, typed (number), mcq, typed | 3 | m1-p322 |
| Fit a line in one step and say what it costs | l27 | typed (number), predict (plot), mcq, typed, sort, multi | 3 | m1-p323 |
| Take gradient steps by hand and fix a bad learning rate | l28 | typed (number), predict (plot), cloze, predict (descent), mcq, sort, typed | 4 | m1-p324 |
| Explain the zigzag and cure it by scaling | l29 | predict (descent), typed (number), mcq, match, typed | 3 | m1-p325 |
| Choose between all, one and a handful of examples per step | l30 | typed (number), predict (plot), mcq, predict (descent), sort, typed | 3 | m1-p325 |
| Fit curves with a straight model and count its columns | l31 | predict (plot), cloze, typed (number), mcq, match, typed | 3 | m1-p326 |
| Diagnose bias or variance from learning curves | l32 | predict (plot), sort, match, typed (number), typed | 4 | m1-p326 |
| Use ridge regression and choose its price | l33 | predict (plot), typed (number), predict (price), mcq, typed, sort | 3 | m1-p327 |
| Explain why lasso drops features, and when to use it | l34 | predict (price), typed (number), predict (plot), match, mcq, typed | 3 | m1-p327 |
| Stop training in time, and explain double descent | l35 | predict (plot), order, mcq, sort, typed | 3 | m1-p328 |
| Turn a weighted sum into a probability and draw the border | l36 | typed (number), predict (plot), mcq, match, sort | 3 | m1-p329 |
| Compute the log loss and its gradient | l37 | predict (plot), typed (number), mcq, typed, sort | 3 | m1-p329 |
| Turn scores into shares with softmax, and into a loss | l38 | typed (number), predict (softmax), mcq, sort, typed | 4 | m1-p330 |
| Follow a decision tree and say how sure a leaf is | l39 | typed, predict (cuts), typed (number), sort, match | 3 | m1-p331 |
| Compute an impurity and choose a cut as CART does | l40 | typed (number), predict (plot), predict (cuts), order, mcq, cloze | 3 | m1-p331 |
| Limit a tree, and name its weak spots | l41 | predict (verdict), sort, typed (number), cloze, typed | 3 | m1-p332 |
| Forecast numbers with a tree and compute its price | l42 | typed (number), predict (plot), mcq, match, sort, typed | 3 | m1-p332 |
| Explain why a vote beats its voters, and when it doesn’t | l43 | typed (number), predict (plot), sort, mcq, multi | 3 | m1-p333 |
| Explain bagging and use the out-of-bag error | l44 | typed (number), predict (plot), sort, mcq, typed | 3 | m1-p333 |
| Build a random forest and read its importances with care | l45 | typed (number), predict (verdict), predict (bars), match, mcq, typed | 3 | m1-p334 |
| Do one round of AdaBoost by hand | l46 | predict (verdict), typed (number), order, sort, typed | 3 | m1-p335 |
| Add up small trees by gradient boosting, and stop in time | l47 | typed (number), predict (plot), mcq, match, typed | 3 | m1-p336 |
| Choose an ensemble, or none, for a given job | l48 | mcq, order, typed (number), sort, match, typed | 3 | m1-p349 |
| Compute what happens to edges and distances in many dimensions | l49 | predict (plot), typed (number), sort, mcq, typed | 3 | m1-p337 |
| Find the main directions and compute a point’s new numbers | l50 | predict (svd), typed (number), mcq, sort, typed | 3 | m1-p338 |
| Choose the number of dimensions, rebuild, and spot strange examples | l51 | predict (plot), typed (number), match, cloze, typed | 3 | m1-p338 |
| Say when to unroll instead of project, and what a random projection does | l52 | predict (unroll), typed (number), sort, mcq, typed | 3 | m1-p337 |
| Do k-means by hand and start it well | l53 | order, typed (number), predict (huddle), sort, mcq, typed | 3 | m1-p339 |
| Choose the number of groups by elbow and silhouette | l54 | typed (number), predict (plot), sort, match, typed | 3 | m1-p339 |
| Spend a few labels where they bring most | l55 | predict (tint), typed (number), order, typed, mcq, multi | 3 | m1-p340 |
| Find islands of any shape with DBSCAN | l56 | predict (islands), cloze, typed (number), sort, mcq, typed, match | 3 | m1-p341 |
| Learn chances by counting, and avoid the deadly zero | l57 | typed (number), predict (plot), cloze, sort, typed | 4 | m1-p342 |
| Fit a mixture of bells with EM | l58 | predict (plot), typed (number), match, order, typed | 3 | m1-p343 |
| Choose the number of bells by BIC and AIC | l59 | sort, typed (number), predict (plot), cloze, typed | 3 | m1-p344 |
| Flag what doesn’t belong, and set the bar for it | l60 | predict (plot), typed (number), match, sort, mcq, typed, multi | 3 | m1-p345 |
| Weigh exploring against harvesting | l61 | predict (bandit), typed (number), match, sort, mcq, typed | 3 | m1-p346 |
| Carry one detector through all eight steps of a project | l62 | order, multi, predict (verdict), typed, predict (cutoff), typed (number), match | 3 | m1-p347 |

**Changed from the plan.** The unit grew from fourteen lessons to sixty-two, about twelve hours. It covers chapters 1 to 8 of Géron’s book and chapter 6 of Ferreira & Dias; the ledger shows which sections are short or an overview. New against the plan: online learning with a guard, the fourth pile that tells learning by heart from another world, calibration, double descent, an ensemble’s limit when its models copy each other, spreading a few labels, chances by counting, exploring against harvesting, and a last lesson that carries one detector through all eight stops of a project. All examples are the boat’s: patches from the water, kilos at the boom, currents, finds on a scale. The numbers in them are made up and marked as such.

**New in the app.** Fourteen diagrams: `verdict` (what a model would say at each spot, with its mistakes on fresh patches), `cuts` (separate the patches yourself), `cutoff` (move the bar and pay for the mistakes), `mixups` (a confusion table read in four ways), `softmax`, `folds` (cross-validation row by row), `piles` (sort whole trips into learning, choosing and exam), `descent` (downhill on a map, start where you like), `price` (ridge and lasso on the map of weights), `huddle` (k-means step by step), `islands` (DBSCAN), `unroll` (a spiral pressed flat or rolled out), `tint` (a picture in few colours) and `bandit` (24 trips, four places). They run on real learning methods written for the app: trees, forests, AdaBoost, gradient boosting, nearest neighbours, logistic regression, k-means, mixtures of bells. With them come 38 plot models.

**Also changed.** Words between single stars now show in italics. Before, the stars themselves were visible in about 50 places in units 2 to 13 and in the maths.

**Numbers.** All 94 number answers and 322 further figures were worked out a second time by a separate script with its own versions of the methods; only the made-up data points were shared. That check made one sentence more careful, and five answers now accept a rounder number. All 84 puzzles were solved in the running app, one after the other. The Python in the lessons was read through but not run: there is no Python on this computer.

**Slips found in the books, checked on the printed pages.** Ferreira & Dias, p. 155: 0.7458 is printed as the chance of a banana given yellow; it is the chance given yellow *and* moon-shaped, and from the 16 cases of the table the chance given yellow is 4/7. The smoothed 0.2873 on pp. 161 and 162 comes about in the same way. Algorithm 6.1 has the condition for stopping the wrong way round. The lessons use the corrected versions, and the reading guide has you work out the first one yourself.

**Limits.** The unit teaches the methods on two or a few measurements per patch, so that every border can be drawn. Pictures as such come in unit 15. The bandit lesson is an overview, as planned.

**Worth judging.** Sixty-two lessons is a lot. The route through them is the order of a project, not the order of the book. If you want to get to the pictures sooner, lessons 1 to 38 are what unit 15 builds on; 39 to 61 can wait.

**Episode.** "Past questions", 9 minutes, 6 chapters: ten thousand pictures and no mistake, the curve that touched every dot, the exam paper in the drawer, two million letters in 1936, ninety-nine percent right and no bottle found, and what happens after the good mark. Speech recognition caught 77% of the words. The exam with past questions and the program that always says "water" are illustrations, marked as such in `reviewNotes`; the poll of 1936 follows the book.

## Unit 15, Vision for floating debris

75 lessons, 1016 minutes, 849 steps, 238 cards, 42 problems with full solutions, 63 reading chunks.

| Objective | Lesson | Tested by | Cards | Problem |
| --- | --- | --- | --- | --- |
| Say what a neuron works out, and read its weights | l1 | predict (neuron), typed (number), match, mcq, typed, multi | 3 | m1-p350 |
| Correct a neuron by the perceptron rule, and say when that ends | l2 | predict (nudge), typed (number), order, multi, typed | 3 | m1-p350 |
| Explain what a hidden layer adds, with exclusive or | l3 | predict (neuron), mcq, typed (number), predict (playground), cloze, typed | 3 | m1-p351 |
| Say why there has to be a bend between two layers, and build a curve from hinges | l4 | typed (number), predict (hinges), mcq, predict (plot), match, typed, sort | 3 | m1-p351 |
| Work out a dense layer as a matrix product and count its weights | l5 | predict (shapes), typed (number), match, typed, predict (layers), multi | 3 | m1-p351 |
| Go forward and back through one neuron by hand | l6 | predict (blame), typed (number), match, mcq, order | 3 | m1-p352 |
| Send blame back through a layer, over several paths and through a bend | l7 | typed (number), predict (blame), mcq, cloze, predict (playground), multi | 3 | m1-p352 |
| Compare four ways to a slope, and use a nudge as a check | l8 | predict (plot), typed (number), match, typed, multi | 3 | m1-p352 |
| Say why the start weights have to be random, and compare runs fairly | l9 | predict (playground), typed (number), mcq, typed, multi, cloze | 3 | m1-p353 |
| Choose the end and the cost of a network to fit the question | l10 | sort, mcq, typed (number), predict (plot), typed | 3 | m1-p354 |
| Choose depth, width and learning rate for a first try | l11 | mcq, predict (playground), typed (number), sort, typed | 3 | m1-p355 |
| Use tensors: shape, type, copy or view, and the graphics card | l12 | typed, typed (number), predict (shapes), mcq, sort | 4 | m1-p356 |
| Let PyTorch work out slopes, and keep them clean | l13 | typed (number), match, predict (plot), order, mcq, typed | 3 | m1-p357 |
| Write the five lines of a training loop | l14 | typed (number), order, mcq, match, predict (playground), typed, multi | 3 | m1-p357 |
| Stack layers, count their weights, and write a module of your own | l15 | typed (number), predict (layers), cloze, mcq, typed, sort | 3 | m1-p355 |
| Feed a network in batches with a dataset and a loader | l16 | typed (number), order, predict (plot), match, mcq, typed | 3 | m1-p357 |
| Test a network properly while it trains | l17 | sort, typed (number), predict (plot), multi, typed | 3 | m1-p357 |
| Build networks with several inputs, a shortcut or several answers | l18 | typed (number), mcq, predict (blame), multi, typed | 3 | m1-p354 |
| Build a classifier for photos, and turn its scores into an answer | l19 | typed (number), predict (softmax), match, order, typed | 4 | m1-p354 |
| Let a search program choose the settings, and break off hopeless tries | l20 | predict (plot), mcq, typed (number), order, typed | 3 | m1-p358 |
| Save a network with everything it needs, load it safely, and speed it up | l21 | order, mcq, multi, typed (number), match, typed | 3 | m1-p358 |
| Explain why the signal dies or explodes in deep networks | l22 | typed (number), predict (plot), mcq, sort, typed | 3 | m1-p353 |
| Choose start weights by the number of inputs and the bend | l23 | typed (number), match, predict (plot), multi, typed | 3 | m1-p353 |
| Spot dead neurons, and choose a bend | l24 | typed (number), predict (playground), predict (plot), match, sort, typed | 3 | m1-p352 |
| Work out batch normalisation by hand, in training and in use | l25 | typed (number), predict (plot), mcq, sort, typed | 3 | m1-p359 |
| Tell layer from batch normalisation, and clip slopes | l26 | typed (number), sort, predict (race), order, mcq, typed | 3 | m1-p359 |
| Work out momentum, and say where it helps | l27 | typed (number), predict (plot), predict (race), mcq, match, typed | 3 | m1-p360 |
| Work out RMSProp and Adam, and choose an optimizer | l28 | typed (number), predict (race), match, mcq, typed | 3 | m1-p360 |
| Plan the learning rate over time, and find its top speed | l29 | typed (number), match, predict (plot), order, typed | 4 | m1-p360 |
| Use dropout and other leashes, and get the scale right | l30 | predict (dropout), typed (number), mcq, predict (playground), sort, typed | 3 | m1-p361 |
| Ask a network many times, and read the spread | l31 | typed (number), predict (dropout), sort, mcq, multi, typed | 3 | m1-p361 |
| Read learning curves, and choose the next single change | l32 | match, order, predict (plot), sort, mcq, typed | 4 | m1-p362 |
| Say why dense layers fail for photos, and what windows do better | l33 | typed (number), mcq, match, predict (layers), sort, typed | 3 | m1-p364 |
| Slide a window by hand, and count a layer’s weights | l34 | typed (number), predict (kernel), match, mcq, typed | 4 | m1-p363 |
| Work out sizes from padding, window and stride | l35 | typed (number), predict (kernel), match, predict (plot), mcq, typed | 3 | m1-p363 |
| Work with stacks of maps, and with windows of one dot | l36 | typed (number), order, predict (layers), sort, cloze, typed | 3 | m1-p364 |
| Pool a map by hand, and say what it gains and loses | l37 | typed (number), predict (pool), sort, mcq, typed | 3 | m1-p363 |
| Build a small CNN, and work out how much it sees | l38 | predict (layers), typed (number), predict (sight), order, mcq, typed | 3 | m1-p364 |
| Work out weights, work and memory of a CNN | l39 | typed (number), predict (layers), match, multi, typed | 3 | m1-p365 |
| Say what LeNet, AlexNet, VGG and GoogLeNet each added | l40 | multi, predict (bars), typed (number), match, mcq, typed | 3 | m1-p366 |
| Explain what a shortcut makes easy, and build one | l41 | typed (number), predict (plot), mcq, sort, typed | 3 | m1-p366 |
| Compare cheaper kinds of layers, and choose a network for the board | l42 | typed (number), predict (layers), match, sort | 3 | m1-p366 |
| Vary photos so that the label stays right | l43 | predict (augment), sort, mcq, typed (number), multi, typed | 3 | m1-p367 |
| Fine-tune a borrowed network on few photos | l44 | mcq, order, predict (plot), match, multi, typed | 4 | m1-p367 |
| Find out what a network looks at, and set it a trap | l45 | match, mcq, predict (bars), typed (number), sort, cloze, typed | 3 | m1-p368 |
| Describe a box by numbers, and price its error fairly | l46 | typed (number), predict (boxes), mcq, sort, typed | 3 | m1-p369 |
| Work out IoU and GIoU | l47 | typed (number), predict (boxes), sort, match, typed | 3 | m1-p369 |
| Say how one pass can replace a sliding network | l48 | typed (number), predict (plot), mcq, cloze, order, typed | 3 | m1-p370 |
| Tidy up overlapping boxes with NMS, and know its limits | l49 | order, predict (nms), match, typed (number), sort, multi, typed | 3 | m1-p370 |
| Read what a YOLO cell says | l50 | typed (number), predict (cells), match, mcq, typed | 3 | m1-p370 |
| Work out average precision by hand, and read mAP with care | l51 | typed (number), predict (ranked), sort, typed, mcq | 3 | m1-p371 |
| Work out how far a detector sees, and choose lens and input size | l52 | typed (number), predict (far), match, mcq, sort, typed | 3 | m1-p372 |
| Turn a box into bearing and distance, with an error | l53 | typed (number), predict (look), sort, mcq, typed | 3 | m1-p372 |
| Choose a detector by sight, speed and licence | l54 | match, predict (bars), mcq, sort, order, typed (number), typed | 3 | m1-p373 |
| Follow bottles from photo to photo with a filter and an assignment | l55 | order, predict (badge), typed (number), sort, cloze, typed | 3 | m1-p374 |
| Say what a mask adds, and how a network draws it | l56 | sort, predict (mask), typed (number), cloze, mcq, typed | 3 | m1-p375 |
| Find out where a detector fails: light, water, place | l57 | predict (plot), match, typed (number), multi, order, typed | 3 | m1-p376 |
| Plan photos and labels by a table | l58 | typed (number), multi, predict (piles), sort, typed | 3 | m1-p376 |
| Write the exam before training | l59 | sort, typed (number), predict (plot), order, mcq | 3 | m1-p377 |
| Fit a network onto a small computer, and work out the reaction time | l60 | predict (plot), typed (number), sort, mcq, typed | 4 | m1-p373 |
| Set up a forecast that everything else has to beat | l61 | predict (plot), typed (number), predict (bars), order, sort, typed | 3 | m1-p378 |
| Say how a network remembers, and what its doors do | l62 | typed (number), predict (plot), match, sort, typed | 4 | m1-p379 |
| Explain embeddings and tokens, and compare two places | l63 | typed (number), predict (arrows), match, typed, sort | 3 | m1-p380 |
| Work out attention by hand | l64 | typed (number), predict (attend), order, match, mcq, typed | 3 | m1-p380 |
| Read a transformer block | l65 | predict (attend), typed (number), predict (shapes), order, sort, typed | 4 | m1-p381 |
| Say how language models learn, and why they make things up | l66 | predict (softmax), typed (number), sort, multi, typed | 4 | m1-p382 |
| Explain how a transformer sees a photo and finds boxes | l67 | typed (number), sort, predict (bars), match, mcq, typed | 3 | m1-p383 |
| Say how photos and words share one space, and use that for labelling | l68 | typed (number), predict (attend), multi, order, match, typed | 3 | m1-p384 |
| Use an autoencoder as an alarm for what’s never been seen | l69 | predict (squeeze), mcq, typed (number), match, typed | 3 | m1-p385 |
| Compare VAE, GAN and diffusion | l70 | typed (number), sort, predict (noise), match, typed | 4 | m1-p386 |
| Work out returns and Q-learning on a small map | l71 | match, typed (number), predict (bars), predict (learner), sort, typed | 4 | m1-p387 |
| Say how networks learn to act, and why the simulator comes first | l72 | match, typed (number), sort, mcq, multi, typed | 4 | m1-p388 |
| Pass messages along a graph by hand, and spot over-smoothing | l73 | sort, typed (number), predict (plot), match, multi, typed | 3 | m1-p389 |
| Predict several answers at once, with a mixture or a flow | l74 | typed (number), predict (bars), match, predict (plot), sort, typed | 3 | m1-p390 |
| Carry a detector from the photos to a message the boat can steer by | l75 | order, match, predict (bars), typed (number), predict (plot), sort | 3 | m1-p391 |

**Changed from the plan.** The unit grew from fourteen lessons to seventy-five, about seventeen hours. It covers chapters 9 to 19 and both appendices of Géron’s book, and the parts of Bishop & Bishop that the plan sends here: networks, training, convolution, attention, graphs, autoencoders, mixtures and flows. Géron’s chapter 17 is only a pointer to the web in the printed book, so it has no lesson. Against the plan, the detectors are those of December 2026 (YOLO26 and RF-DETR), and lesson 54 is as much about their licences as about their speed.

**New in the app.** Twenty-five diagrams: `neuron`, `nudge` (the perceptron, patch by patch), `playground` (a small network that really trains while you watch), `hinges` (bend a line with your own corners), `shapes`, `layers` (stack layers and see weights, memory and field of view), `blame` (backpropagation on a graph, step by step), `race` (four optimizers downhill), `dropout`, `kernel` (set the nine numbers of a window yourself), `pool`, `sight`, `augment`, `boxes` (draw one, push one, read the overlap), `nms`, `cells`, `ranked` (precision, recall and AP from one list), `far` (dots on a bottle at a distance), `look` (from a box to a place on the water), `badge` (tracking), `mask`, `attend`, `squeeze` (an autoencoder), `noise` (diffusion) and `learner` (Q-learning on a small harbour). They compute what they show: small networks, kernels, filters and tables run in the app. With them come 23 plot models.

**Also changed: fill-in questions.** The proofreading brought up an old mistake. In units 13 and 14 I had listed wrong words beside the right one for each gap, as if they were choices, but the app took every word on the list as correct. Twenty-six questions there, and nine in this unit, now show the words to tap, and only the right one counts. Questions in the other units accept typed answers as before; their lists were read through again and hold only real alternatives.

**Proofreading.** Five separate readers went through the lessons and problems, a sixth through the reading guide. Their task was to recompute the numbers and to compare the texts with the books. The first five found about 150 points, among them real mistakes: a distance the wrong way round, a wrong claim about tanh, orders with more than one right answer, a puzzle whose easiest solution taught the opposite of its lesson. All were corrected or, in a few cases, decided against with a reason. In the reading guide 19 questions didn’t fit the pages they pointed to, seven page ranges were a page or two off and a dozen questions were unclear; all of them are changed. The sixth reader worked from the text only, so questions about drawings rest mostly on the captions.

**Numbers.** All 138 number answers and 55 further figures were worked out a second time by a separate script. All 92 puzzles were solved in the running app. The PyTorch in the lessons was read through and compared with the current documentation where it matters, but not run: there is no Python on this computer.

**Slips found in the books, checked on the printed pages.** Géron, p. 335: EfficientNet’s third factor is printed as 1.1; the paper has 1.15, and only that comes near the rule on the same page. Géron, p. 573: the range of a signed 64-bit number is printed as −2³² to 2³² − 1; it is −2⁶³ to 2⁶³ − 1. The reading guide has you find both. Géron, p. 323, gives 17% as AlexNet’s error in the competition of 2012; the paper has 15.3% there (seven networks averaged), and 17.0% for the photos of 2010. The lesson uses 15.3%.

**Sources that could not be read.** The paper on the FloW photos sits on a site that refuses automated reading. Its numbers come from a later paper that uses the photos (Li et al. 2023), and the lessons say so. The photos themselves are given out on request, without a stated licence.

**Limits.** The small networks in the diagrams learn made-up patches, not photos. Transformers, diffusion, graphs and learning by reward get enough to understand and judge them, not enough to build large ones.

**Worth judging.** For your boat, lessons 1 to 60 and 75 are the path. Lessons 61 to 74 follow the books further than a debris detector needs; they can wait.

**Episode.** "The wolf in the snow", 11 minutes, 6 chapters: a list of a million numbers, a painted wall seen through paper tubes, who told whom, the snow behind the wolf, a bottle six dots wide, and why the camera can’t be trusted on its own. Speech recognition caught 80% of the words. The wall, the paper tubes and the bottle photos from the pier are illustrations, marked as such in `reviewNotes`; the dates and shares follow the books and papers listed with the episode.

## Unit 16, A boat you can trust

63 lessons, 813 minutes, 702 steps, 189 cards, 42 problems with full solutions, 40 reading chunks.

| Objective | Lesson | Tested by | Cards | Problem |
| --- | --- | --- | --- | --- |
| Say why a boat was hit although everything on board worked, and split the watch from the machine | l1 | typed (number), multi, order, sort, mcq, typed | 3 | m1-p392 |
| Work out from how far off a small boat can be seen, and how much time that leaves | l2 | typed (number), predict (spotted), sort, mcq, typed | 3 | m1-p392 |
| Write who watches, who steers, and how the watch is handed over | l3 | predict (plot), typed (number), sort, mcq, typed | 3 | m1-p393 |
| Split the boat into layers and say what each owns | l4 | label, typed (number), sort, mcq, match, typed | 3 | m1-p394 |
| Break a mission into operations, tasks and actions with conditions before and after | l5 | sort, predict (modes), mcq, order, typed | 3 | m1-p394 |
| Write down what each layer promises and assumes | l6 | sort, typed (number), match, mcq, typed | 3 | m1-p394 |
| Draw a table of modes and find its holes | l7 | predict (modes), multi, typed, order, mcq | 3 | m1-p395 |
| Write a rule as “always” or “some day”, and check it on a trace | l8 | sort, match, predict (modes), typed (number), mcq, typed | 3 | m1-p395 |
| Let the smallest wish win, without windup | l9 | predict (plot), typed (number), mcq, sort | 3 | m1-p396 |
| Say what mid-ranging, disturbance observer, predictor and filter pair are good for | l10 | typed (number), mcq, predict (plot), match | 3 | m1-p397 |
| Find the best speed with small swings | l11 | typed (number), match, predict (plot), sort, mcq, typed | 3 | m1-p398 |
| Spot integrators that fight, and share the load | l12 | typed (number), predict (plot), sort, mcq, typed | 3 | m1-p400 |
| Work out the relative gain and choose the pairing | l13 | cloze, typed (number), predict (plot), match, mcq, typed | 3 | m1-p399 |
| Compare one agent with several, and say what situation awareness is | l14 | sort, order, match, mcq, typed | 3 | (understand level, none needed) |
| Follow a service from the advert to the answer | l15 | sort, match, order, predict (modes), mcq, typed | 3 | (understand level, none needed) |
| Lay the boat out as nodes and topics | l16 | label, typed (number), cloze, predict (programs), sort, mcq, typed | 3 | m1-p401 |
| Choose between topic, service and action, and set parameters | l17 | sort, predict (modes), typed (number), multi, mcq, typed | 3 | m1-p401 |
| Set the quality of a connection so that both ends agree | l18 | match, predict (qos), sort, order, mcq, typed | 3 | m1-p401 |
| Notice silence with a deadline and a heartbeat, and start nodes in order | l19 | match, predict (watchdog), typed (number), predict (modes), order, mcq, typed | 3 | m1-p405 |
| Keep frames and conventions apart | l20 | typed (number), match, label, mcq, typed | 3 | m1-p402 |
| Plan what’s recorded, and play it back | l21 | order, typed (number), predict (bars), multi, typed | 3 | m1-p403 |
| Draw the whole boat as nodes | l22 | predict (programs), sort, typed, match, mcq | 3 | m1-p401 |
| Tell fault, error and failure apart | l23 | sort, order, match, mcq, typed | 3 | m1-p404 |
| Set a watchdog’s patience | l24 | mcq, predict (watchdog), typed (number), multi, match, typed | 3 | m1-p405 |
| Find contradictions between sensors, and weigh delay against false alarms | l25 | match, predict (plot), typed (number), mcq, typed | 3 | m1-p406 |
| Work out what a vote of three brings | l26 | predict (plot), typed (number), sort, mcq, typed | 3 | m1-p407 |
| Work out what a common cause does to two of a kind | l27 | match, predict (plot), typed (number), sort, mcq, typed | 3 | m1-p407 |
| Build a fault tree and read its cut sets | l28 | sort, predict (faulttree), typed (number), multi | 3 | m1-p408 |
| Go through a command with guidewords | l29 | match, sort, typed (number), order, mcq, multi, typed | 3 | m1-p409 |
| Judge a risk without made-up numbers | l30 | predict (risk), sort, match, typed (number), mcq, typed | 3 | m1-p410 |
| Test a safeguard with five questions | l31 | match, typed (number), sort, mcq, typed | 3 | m1-p410 |
| Choose the safe state for each place | l32 | match, predict (drill), typed (number), sort, order, mcq, typed | 3 | m1-p411 |
| Tell envelope, degraded state, fallback and contingency apart | l33 | sort, predict (envelope), match, typed (number), mcq, typed | 3 | m1-p412 |
| Put a simple guard behind a clever program | l34 | match, predict (guardian), typed (number), sort, mcq, typed | 3 | m1-p413 |
| Drive so that a detector may be wrong | l35 | predict (plot), sort, order, typed (number), mcq, typed | 3 | m1-p413 |
| Build a stop that needs nothing | l36 | predict (stopper), match, mcq, typed (number), order, typed | 3 | m1-p414 |
| Rank the messages for a thin link, and write a ladder for silence | l37 | predict (narrow), typed (number), predict (modes), mcq, sort, typed | 3 | m1-p415 |
| Repair a plan or make a new one | l38 | match, predict (modes), typed (number), sort, mcq, typed | 3 | m1-p432 |
| Work out when to turn for home | l39 | typed (number), predict (plot), mcq, sort, typed | 3 | m1-p416 |
| Give every sensor and actuator failure a safe response | l40 | predict (drill), match, typed (number), sort, order, mcq, typed | 3 | m1-p419 |
| Write a requirement that can fail | l41 | match, sort, cloze, mcq, typed (number), multi, typed | 3 | m1-p417 |
| Fit tests to the floors of the V | l42 | label, sort, match, typed (number), order, mcq, typed | 3 | m1-p418 |
| Write a use case with its second path | l43 | sort, order, match, typed (number), mcq, typed | 3 | m1-p433 |
| Write tests for a part, a pair and the whole | l44 | typed (number), match, sort, mcq, typed | 3 | m1-p418 |
| Put faults in on purpose, in every phase | l45 | predict (drill), match, order, typed (number), mcq, sort, typed | 3 | m1-p419 |
| Work out how many trips prove a rate | l46 | predict (plot), typed (number), mcq, match, typed | 3 | m1-p420 |
| Plan the steps from simulator to open water | l47 | sort, mcq, match, typed (number), order, typed | 3 | m1-p421 |
| Plan the first hour on the water | l48 | order, multi, typed (number), match, mcq, typed | 3 | m1-p422 |
| Find the first link of a chain in a log | l49 | sort, typed, predict (logbook), match, mcq, typed (number) | 3 | m1-p423 |
| Write a report that others can learn from | l50 | predict (logbook), sort, mcq, typed | 3 | m1-p423 |
| Say what the MASS Code covers and what it doesn’t | l51 | sort, order, mcq, match, typed (number), multi, typed | 3 | (understand level, none needed) |
| Write a ConOps for one trip | l52 | match, label, typed, sort, mcq, cloze | 3 | m1-p424 |
| Say what to ask NIWA, the NCC and the people of the bay, and in which order | l53 | match, sort, typed, mcq, order, multi | 3 | m1-p425 |
| Protect commands with signatures, and notice a false position | l54 | label, sort, typed (number), predict (plot), match, mcq, typed | 3 | m1-p426 |
| Give a language model a job that it can’t break anything with | l55 | sort, typed, order, match, typed (number), mcq, multi | 3 | m1-p426 |
| Say what a self-tuning gain does, and put it on a leash | l56 | label, predict (plot), typed (number), match, multi, typed, mcq | 3 | m1-p427 |
| Learn the boat’s numbers on the way, with forgetting | l57 | typed (number), predict (plot), order, mcq, sort, typed | 3 | m1-p428 |
| Say when a boat learns nothing, and shake her on purpose | l58 | typed (number), predict (plot), mcq, sort, match, typed | 3 | m1-p428 |
| Choose where to look next | l59 | typed (number), predict (gaze), match, sort, mcq, typed | 3 | m1-p430 |
| Pass on belief instead of verdicts | l60 | label, typed (number), mcq, order, sort, typed, multi | 3 | m1-p429 |
| Decide whether two readings have one cause | l61 | predict (plot), typed (number), match, mcq, sort, typed | 3 | m1-p429 |
| Say what’s solid and what’s open | l62 | sort, match, mcq, typed, multi | 3 | (understand level, none needed) |
| Put the whole boat together, and find its weakest place | l63 | order, match, predict (drill), typed (number), sort, typed, mcq | 3 | m1-p431 |

**Changed from the plan.** The unit grew to sixty-three lessons, about thirteen and a half hours. It covers chapter 15 of *Feedback Systems*, all of Insaurralde’s book on marine autonomy, and the last chapters of Ferreira & Dias. Where the books are silent it uses the IMO’s code for ships without crews (2026), the American report on the yellow boat run over on Lake Erie, a method for judging risk written by DNV for the European Maritime Safety Agency, the Fault Tree Handbook of 1981, Nigeria’s waterway and radio rules, and the documentation of ROS 2.

**New in the app.** Fourteen diagrams: `spotted` (would you see her?), `modes` (drive a table of modes with events), `programs` (stop a node and see who starves), `qos`, `watchdog`, `faulttree`, `risk`, `envelope`, `stopper` (a stop circuit), `guardian` (a simple guard over a clever planner), `drill` (a practice trip with a fault), `narrow` (ranks on a thin link), `logbook` (find the first link) and `gaze`. And sixteen plot models.

**Proofreading.** Six separate readers: four for the lessons, one for the problems, one for the reading guide. Their task was to recompute the numbers and to compare the texts with the sources. They found about 190 points, among them real mistakes: a marked answer that contradicted its own explanation, a laser mounted so high that it would have looked over a swimmer’s head, a test that let 41 of 100 poor boats pass where the lesson said 22, two ROS commands that no longer work or test the wrong thing, a stop test that couldn’t find a stuck relay, and a boat that used 90 W in one lesson and 127 W in another. All were corrected or, in a few cases, decided against with a reason. The last two problems (p432 and p433) were written afterwards: their numbers were recomputed, but no second reader has seen them.

**Numbers.** All 78 number answers in the lessons and 45 further figures were worked out a second time by a separate script. All 49 puzzles were solved in the running app. One of them could be solved with half of what it asked for; its goal has been changed. The ROS code was compared with the documentation but not run: ROS isn’t installed on this computer.

**Sources that could not be read.** The ROS documentation site refuses automated reading; the lessons follow its text as published on GitHub. The full judgments of the Supreme Court on inland waterways weren’t found, only press reports, and the lesson says so. The British report on the collision of September 2025 is an interim one, without causes.

**Limits.** Lesson 53 is no legal advice. It says whom to ask and what to ask, and that the picture has changed twice in three years. No rule was found that was written for a boat without a crew.

**Worth judging.** Lessons 1 to 3, 7, 24, 28 to 37 and 44 to 50 are the ones to read before anything goes into the water. Lessons 10, 14, 15 and 56 to 62 follow the books further than your first boat needs.

**Episode.** "A bang on the iron", 11 minutes, 6 chapters: the yellow boat nobody saw, the man at the gate, where stopping isn’t safe, the learner and the teacher with the second brake, three hundred quiet trips, and what to do before she goes out. Speech recognition caught 82% of the words. The man at the gate and the driving lesson are illustrations, marked as such in `reviewNotes`; the two boats and the rules follow the reports listed with the episode.

## Exam, Module Map and projects
551 lessons, 7,444 minutes (124 hours), 1,939 cards, 433 problems and 383 reading chunks in all, with 16 episodes. The 385 hours of the plan include the reading, the notebook work, the reviews and the four projects.

- Exam: 1,101 questions, two from nearly every lesson, read through one by one. Taken out: questions that lean on the picture, the numbers or the story of the step before, and the ones that name another lesson. Forty-seven very short questions got a few words of context, in the lessons as well. Every exam draws 48, three from each unit, and never two from the same lesson.
- Tried in the running app: stopped at question 13, reloaded, carried on, finished all 48 and saw the result.
- Module Map: 32 key points, two for each unit.
- Four projects, from the learning plan. Each one starts with a requirement on paper and ends with a page on what the thing can’t do.

| Project | Units | What it brings together |
| --- | --- | --- |
| 1 Where am I? | 5 to 9 | a filter for place, heading and gyro bias, checked on 200 trips, then broken: GNSS gone, a toolbox next to the compass |
| 2 Hold that line | 5, 6, 10, 12 | find K and T from a noisy log, an autopilot, six strips in a current, then delay, a poor model and a crooked motor |
| 3 Out of her way | 13 | an avoider against 396 meetings: she does her part, does nothing, or does the wrong thing; then with noise |
| 4 Is that a bottle? | 14, 15 | a detector from your own photos, an exam that counts events, and what the count proves |

- Teach-back: explain to a ferry skipper on the lagoon how a boat with nobody on board gets across.

**Changed from the plan.** The plan had the avoidance project “in MSS”. It now starts on a simple boat you write yourself, since that needs neither MATLAB nor Octave; Fossen’s MSS is the step after it. In project 1 a phone log is enough, and in project 4 a phone on a stick: neither needs a boat.

**Two independent readers** rebuilt all four projects in programs of their own, from the texts alone. Projects 1 and 4 came out the same. In project 2 they found a real mistake of mine: the crooked motor was simulated too gently (31% of the time on the line; 17% is right). They also showed that at 1.6 m/s of current the program breaks instead of holding the line. In project 3 the text left out rules that my program used, and the charts hid something: a boat that acts early often turns aside although the other one is already giving way. I rebuilt that simulation with every setting written down, ran the noisy cases five times each, and gave the trade-off a table of its own. Some of their numbers for project 3 still differ from mine, since their program chose other settings where the text was silent; the corrected version hasn’t been rebuilt by anybody else.

**Numbers.** Every figure in the worked answers of projects 1 to 3 comes from simulations that were run for this, in JavaScript. The Python in the text was not run, since Python isn’t installed on this computer. In project 4 the exam log and the table of rounds are made up, and say so; the limits (11.0%, 7.75 and so on) were worked out exactly.

**What the simulations taught the author.** Five results weren’t expected, and are now the point of the projects: a gate makes a compass that’s 12° off more harmful, not less; the integral in the guidance learns the wrong thing on strips that go up and down; fitting to the orders instead of the real helm spoils T; the memory of the avoider is useless without noise and vital with it; and the earlier a boat stops trusting the other one, the less it can be trusted itself.

**Ideas for ten more episodes** (none is recorded; each has its sources in the module):

1. The innocent sensor. A toolbox lies next to the compass, and the filter blames the satellites. (project 1, units 8 and 9)
2. The strip that learned the wrong thing. Why a clever integral fails when you mow up and down. (project 2, unit 12)
3. A calm mind and a late one. Memory, smoothing, and an avoider that changes its mind 52 times. (project 3, unit 13)
4. Ninety-three percent, and not proven. What an exam with 150 bottles may say. (project 4, units 14 and 16)
5. The inclining test. How you find a ship’s most important number with a weight and a pendulum. (unit 3)
6. The current nobody measures. How a filter finds what no sensor sees. (units 8 and 10)
7. Springs in the map. Why coming home repairs the whole trip. (units 9 and 11)
8. The camera on the stick. How many dots a bottle needs, and why it decides more than the network. (unit 15)
9. Who’s the master on an empty boat? The code for ships without crews, and what it leaves open. (units 13 and 16)
10. Blind spots. What a boat can’t know about herself, however good her sensors are. (units 9 and 10)

**Left open in the whole module.** Nobody but speech recognition has listened to the episodes. The Python in units 14 and 15 and in the projects hasn’t been run. Nothing here has been tried on a real boat. The rules for vessels without a crew are moving: lessons 16.51 to 16.53 carry a date and should be looked at again in a year.

**Worth judging.** Is an exam of 48 questions, many with a sum to do, too long for one sitting? It can be left and picked up within a day. Are the projects the right size? They’re meant for several evenings each.
