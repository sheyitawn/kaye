# M1 Autonomy & Robotics: build plan

Approved 22 December 2026. Files beside this one: [ledger.md](ledger.md) (every book section and where it is taught), [figures.md](figures.md) (every numbered figure), [progress.md](progress.md) (where the work stands).

**Content comes before time.** There is one plan, 385 hours, with everything in it. Nothing is shortened or dropped to save hours: when a topic needs more room, its lesson is split in two.

## 1. Brief

The brief in the prompt was blank, so these are filled in from the learning plan.

- **Module:** `m1`, Autonomy & Robotics, kind deep, weeks 3 to 12 in the catalog.
- **Mastery means:** starting from a blank page, I can derive the Kalman filter; fuse GNSS, compass and gyro on my boat; fit a Nomoto model and design a heading autopilot with line-of-sight guidance; decide the COLREGs action in any two-vessel encounter; and plan, train and honestly test a floating-debris detector.
- **Budget:** 385 hours, everything included.
- **Examples come from:** the autonomous boat on the Lagos lagoon, the trash-collecting robot, and Revu where a table device fits better.

### Books

Citations give the page of the edition named here.

| Book | Edition | Read | Used for |
|---|---|---|---|
| Åström & Murray, *Feedback Systems* | 2nd ed., 2021 | S | Units 1, 5, 6, 10. Five published corrections apply (section 3) |
| Labbe, *Kalman and Bayesian Filters in Python* | Current online edition for ch. 7 to 13 and app. H; early draft before that | F | Units 7 to 9 |
| Barfoot, *State Estimation for Robotics* | 2nd ed., 2024 | S | Units 7 to 9. The ledger still lists 1st-edition sections; it moves to the 2nd when unit 7 is built |
| Thrun, Burgard & Fox, *Probabilistic Robotics* | Early draft, 1999-2000 | S | Units 1, 7, 8, 9, 11. The unscented filter comes from Labbe |
| Lynch & Park, *Modern Robotics* | 1st ed., updated preprint | S | Unit 2 |
| Géron, *Hands-On Machine Learning* (PyTorch) | 1st ed., October 2025 | S | Units 14, 15 |
| Bishop & Bishop, *Deep Learning* | 2024 | K | Unit 15 |
| Wilson, *Basic Naval Architecture: Ship Stability* | 2018 | S | Unit 3 |
| Insaurralde, *Intelligent Autonomy for Unmanned Marine Vehicles* | 2015 | S | Units 1, 16 |
| Ferreira & Dias, *Probabilistic Approaches for Robotic Perception* | 2014 | S | Units 2, 7, 11, 14, 16 |

**Missing:** Fossen's *Handbook* (the spine of marine GNC), Smith's DSP guide and the COLREGs. The last two are free online and are treated as sources. In place of Fossen's book the plan uses his free chapter slides, mapped to lessons under *Fossen's handbook* in section 3. The third edition is due from Wiley in 2027, so the second is not worth buying now.

## 2. What mastery looks like

Checked against three outside courses, so the module is not just whatever the books happen to contain:

- NTNU TTK4190, *Guidance, Navigation and Control of Marine Craft, Aircraft and Drones*: https://www.ntnu.edu/studies/courses/TTK4190
- MIT 2.154, *Maneuvering and Control of Surface and Underwater Vehicles*: https://ocw.mit.edu/courses/2-154-maneuvering-and-control-of-surface-and-underwater-vehicles-13-49-fall-2004/
- MIT 16.30, *Feedback Control Systems*: https://ocw.mit.edu/courses/16-30-feedback-control-systems-fall-2010/

| Area | Remember, understand | Apply | Analyse, create |
|---|---|---|---|
| Control | What feedback can and cannot do; what P, I and D each do | Linearise, place poles, read margins | Tune on the water, then defend the robustness |
| Signals | What a spectrum shows | Choose a sample rate and a filter | Trade smoothing against delay in a loop |
| Estimation | The Bayes filter and its assumption | Run and code a Kalman filter; run an EKF update | Derive the gain; prove a filter is overconfident |
| Frames | Heading, course, sideslip | Chain transforms; compute odometry | Find the frame error in a wrong result |
| Localisation | The kinds of localisation problem | Run Monte Carlo localisation | Detect a wrong belief and recover |
| Marine GNC | Surge, sway, yaw, added mass | Predict a turn from K and T; compute an LOS course | Identify K and T from logs; design the autopilot |
| COLREGs | Rules 4 to 19 | Classify an encounter; compute closest approach | Turn the rules into constraints; judge a compliance claim |
| Machine learning | Why models fail | Train, validate, choose a threshold | Write the test plan before the code |
| Systems | Layers, faults, the MASS Code | Write a testable requirement | Give each failure a safe response |

**Covered by those courses, left out here:** backstepping, sliding mode, passivity, dynamic positioning, towing and propulsion modelling. They matter for large or fully actuated vessels, not for a two-thruster boat. Named in unit 12, not taught.

## 3. Gaps, dated parts and errors

### Gap fills

| ID | What the books miss | Source |
|---|---|---|
| G1 | Signals, sampling, Fourier and digital filters: no book here covers them | Smith, *The Scientist and Engineer's Guide to DSP*, ch. 2, 3, 5-12, 14-16, 19, 21: https://www.dspguide.com/pdfbook.htm |
| G2 | Nonlinear filtering, unscented and particle filters, smoothing, least squares, filter evaluation | Labbe, current edition, ch. 7-13 and app. H (CC BY 4.0): https://github.com/rlabbe/Kalman-and-Bayesian-Filters-in-Python |
| G3 | Hull forces, 3-DOF manoeuvring, Nomoto | Triantafyllou & Hover, *Maneuvering and Control of Marine Vehicles* (MIT OCW 2.154, CC BY-NC-SA); Fossen lecture slides ch. 2, 3, 4, 6, 7, 9, 10: https://github.com/cybergalactic/FossenHandbook |
| G4 | Heading autopilot, reference models, LOS and integral LOS | Fossen slides ch. 11, 12, 13, 15; Fossen, Pettersen & Galeazzi 2015, *IEEE Trans. Control Systems Technology* |
| G5 | A simulated small vessel | MSS (MIT, runs in Octave), `SIMotter.m`: https://github.com/cybergalactic/MSS · Python Vehicle Simulator (MIT), `otter.py`: https://github.com/cybergalactic/PythonVehicleSimulator · Fossen's guides *How to build your own 6-DOF marine craft model with waves* and *How to simulate ocean waves in MSS* (both 24 November 2026) |
| G6 | The collision rules | US Coast Pilot 4, app. A, Navigation Rules, 20 December 2026: international and inland text side by side. The lessons teach the **international** text: https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp4/CPB4_AppendixA_WEB.pdf |
| G7 | Collision-avoidance research | Kuwata, Wolf, Zarzhitsky & Huntsberger 2011, *Safe Maritime Navigation with COLREGS Using Velocity Obstacles*, IROS: https://www-robotics.jpl.nasa.gov/media/documents/Kuwata11IROS_final_v3.pdf · Burmeister & Constapel 2021, *Frontiers in Robotics and AI* 8:739013 · Hu, Hu, Naeem & Wang 2022, *Journal of Automation and Intelligence* 1:100003 · Eriksen, Bitar, Breivik & Lekkas 2020, *Frontiers in Robotics and AI* 7:11 |
| G8 | Rules for autonomous ships | IMO MASS Code, MSC.595(111), adopted 21 May 2026, and the IMO FAQ |
| G9 | Current robot middleware | ROS 2 documentation; release dates from https://endoflife.date/ros-2 |
| G10 | Pictures of rubbish on water | Cheng et al. 2021, *FloW*, ICCV: 2,000 images, 5,271 labelled objects. The publisher’s page refuses automated reading, so the figures come from Li et al. 2023, *JMSE* 11(12), 2234, which describes and uses the data; also *WasteBench* (arXiv 2611.39536) and *WaterScenes* (arXiv 2307.06505) |
| G11 | Current detectors and their licences | Ultralytics YOLO26 docs and paper (arXiv 2606.03748); RF-DETR documentation |
| G12 | Which heading sensor to buy, and how it fails | Henkel 2017 (PMC5492446); Kozlov & Kapralov 2022 (PMC9824128), both *Sensors* |
| G13 | Inertial navigation with rotation errors | Barfoot, 2nd ed. 2024, ch. 9.4: https://asrl.utias.utoronto.ca/~tdb/bib/barfoot_ser24.pdf |
| G15 | Local conditions | Commodore Channel studies: tides are semi-diurnal, about 1 m mean range and 1.5 m at springs. **No published current speed found**, so examples will say "assume" |
| G17 | Stability rules after Wilson | IMO MSC.1/Circ.1627 (approved November 2020, interim, still under review) |
| G18 | Nigerian law on uncrewed craft | **Nothing specific found.** NIWA’s regulations of 2023 (G21) ask for a boatmaster on board every vessel underway. The lesson says so and lists what to ask. Since the Supreme Court’s judgment NIWA v. LASWA (5 January 2024, SC/CV/17/2018, read in press reports) licences on inland waterways are for NIWA alone, so LASWA is no longer on the list. It is not legal advice |
| G19 | Blending a gyro with an accelerometer; what a sensor chip’s own filter costs in delay | AHRS documentation, *Complementary Filter*: https://ahrs.readthedocs.io/en/latest/filters/complementary.html · MPU-6050 register table: https://www.i2cdevlib.com/devices/mpu6050 |
| G20 | One collision, minute by minute | NTSB, *Collision between US Navy Destroyer Fitzgerald and Philippine-Flag Container Ship ACX Crystal*, MAR-20/02, 2020 |
| G21 | Rules on Nigeria’s inland waterways | NIWA, *Inland Waterways Transportation Regulations*, 2023: https://niwa.gov.ng/wp-content/uploads/2026/07/INLAND-WATERWAYS-TRANS-REG-2023.pdf |
| G22 | How to judge risks, and how to guard a clever program | EMSA/DNV, *RBAT method description*, rev. 4.2, 2025; US NRC, *Fault Tree Handbook*, NUREG-0492, 1981; Sha, *Using Simplicity to Control Complexity*, IEEE Software 18(4), 2001 |
| G23 | What happened to real boats without people on board | NTSB, MIR-26-32 (Lake Erie), 2026; MAIB, interim report on *Iceni Legend* and *X18*, 2026; ProMare, IBM and press on the *Mayflower Autonomous Ship*, 2021 to 2022 |
| G24 | Radio rules, false commands, false positions, language models | NCC, *Guidelines on the Use of Short Range Devices*; MAVLink, *Message Signing*; University of Texas at Austin, 29 July 2013 (spoofed yacht); ROS 2 design article on DDS security; OWASP LLM01 and LLM06, 2025 |

G14 and G16 were merged into G2 and the errata table.

**Not read in full yet:** the paper on FloW itself in G10 (closed to automated reading; replaced as described there), the MIT textbook (contents only), and Fossen's slides (titles and key parts). Each is read before its unit is written, and a source that does not hold up gets replaced.

### Fossen's handbook

https://github.com/cybergalactic/FossenHandbook. The slides for chapters 1 to 7, 9 to 15 and the two how-to guides were downloaded on 22 December 2026 (16 PDFs, 720 slides, local only). Slide numbers are PDF pages.

| Chapter | Slides | Feeds |
|---|---|---|
| 1 Introduction | 3rd ed. | Background |
| 2 Kinematics | 3rd ed. | Unit 2: frames (5-9), Euler angles and quaternions (13-24), wrapping an angle (26), crab angle, sideslip and course (27, 30, 31), **latitude and longitude to metres (33-40)** |
| 3 Rigid-body kinetics | 3rd ed. | Unit 12: forces on a hull (4-19) |
| 4 Hydrostatics | 3rd ed. | Unit 3: GM (16-17), free surface (25), hanging loads (26), **roll period (19-24)** |
| 5 Seakeeping | 3rd ed. | Unit 12: wind and waves, overview only |
| 6 Manoeuvring | 3rd ed. | Unit 12: added mass and damping (7-30), the 3-DOF model (39-43) |
| 7 Autopilot models | 2nd ed. | Unit 12: course against heading (4-9), Nomoto (10-14), pivot point (15-16). Unit 9: speed and course from GPS positions (6-8) |
| 9 Control forces | 2nd ed. | Unit 12: propellers and a small vessel's motors (3-11), thrusters (12-18) |
| 10 Wind, waves and current | 2nd ed. | Unit 12: wind (4-17), waves (19-58), current (59-63) |
| 11 Introduction to motion control | 2nd ed. | Unit 12: control allocation (8-10, 27-49) |
| 12 Guidance | 2nd ed. | Unit 12: reference models (10-15), line of sight (25-27, 44-51), **waypoints (33-38)**, integral and adaptive line of sight (53-63) |
| 13 Model-based navigation | 2nd ed. | Unit 12: heading and position sensors (6-11), wave filtering (12-24). Units 8 and 9: a second source for Kalman filters (31-47) |
| 14 Inertial navigation | 2nd ed. | Unit 9: a second source beside Barfoot (G13): IMU errors (11-22), error-state filters (55-90) |
| 15 Motion control | 2nd ed. | Unit 12: turning, zigzag and pull-out tests, K and T from a test (11-24), heading autopilot (25-28, 43-50) |
| How to build a model; how to simulate waves | Nov 2026 | Unit 12: the whole loop in simulation |
| 8 Underwater vehicles; 16 Advanced motion control | not downloaded | Outside this module: surface craft with two thrusters |

**Added because of the slides:** three lessons nothing else in the plan covered, in bold above. *From latitude and longitude to metres* (unit 2), *Roll period: stability with a stopwatch* (unit 3) and *Waypoints: when to turn for the next one* (unit 12).

**How far they have been read.** All slide titles, and the text of the parts above that matter most (2, 4, 7, 9 to 13, 15). Equations are pictures, so each is read from the drawn page (`authoring/page.ps1`) when its lesson is written.

**What may be used.** The repository's MIT licence covers only the README and cover picture. The slides state no licence, and some photos in them belong to others, so they are treated like the books: paraphrased and credited, figures redrawn, files never in this repo.

### Dated

- **Insaurralde** predates ROS 2. ROS 1 reached end of life on 1 May 2025. ROS 2 Kilted ends on 31 December 2026, so the lesson uses Jazzy (to May 2029) or Lyrical (to May 2031).
- **Géron** explains the early YOLO versions. Current detectors come from G11.
- **Wilson** predates the interim second-generation guidelines (G17).
- **All the books** predate the MASS Code. It is voluntary, in effect since 1 July 2026, and written for cargo ships, generally over 500 GT. IMO expects a mandatory code by 1 July 2030, in force 1 January 2032.

### Contested, and taught that way

- **"COLREGs-compliant."** The 2021 survey calls full coverage of the rules an open challenge, and the 2022 review notes that following the rules is not the same as a good manoeuvre.
- **Which detector is best.** Roboflow, which makes RF-DETR, says it beats YOLO26; a published analysis of YOLO26 says it beats the related RT-DETR line. I found no neutral head-to-head. The licences are clear, though: YOLO26 is AGPL-3.0 or paid, RF-DETR is Apache 2.0. That matters if the robot becomes a product.
- **Good margins mean a robust loop.** *Feedback Systems* itself shows a counterexample (Fig. 10.13).
- **A detector trained on FloW will work in Lagos.** Untested. The images are from elsewhere, so the test plan needs local pictures.

### Errors in the books

Lessons and problems use the corrected versions.

| Where | Problem | Source |
|---|---|---|
| Feedback Systems, Ex. 5.8 (tanker) | The printed matrices don't follow from the example's own parameters. Straight ahead they give s² + 2.6s − 0.3 (one root at +0.11), and the turning points lie at a sideways speed of ±0.075 and a turn rate of ∓0.19. The conclusion is unchanged: straight ahead is unstable, the two turns are stable | worked out again |
| Feedback Systems, fig. 5.9 | The picture shows a saddle, but the equations printed beside it have the eigenvalues 1 and 3, which makes a source | worked out again |
| Feedback Systems, Ex. 5.18 | Two sign errors in the noise-cancelling law. The correction page disagrees with itself on the sign of e, so I will re-derive it | https://fbswiki.org/wiki/index.php/Errata |
| Feedback Systems, Ex. 7.5 | Feedforward should act on the change in lynx numbers, not the total | same |
| Feedback Systems, Ex. 8.7 | The output matrix should pick out position | same |
| Feedback Systems, Ex. 8.10 | Speed is missing from the error model and two gains are swapped | same |
| Feedback Systems, eq. 14.13 | An "a" should be "s" | same |
| Modern Robotics, ch. 2, 3, 13 | One figure, three exercises, one symbol | http://hades.mech.northwestern.edu/index.php/Modern_Robotics_Errata |
| Basic Naval Architecture, eq. 20 (p. 62) | The sum is 37.549, as in the table beside it; the equation swaps two digits. The area is right | worked out again |
| Basic Naval Architecture, p. 172 | Parametric roll starts when the encounter *frequency* is twice the roll frequency; the text says "period" | IMO code, and the physics |

**Not checked:** the *Probabilistic Robotics* errata page refused the connection. Every equation taken from that draft gets a second source or a derivation.

## 4. Units and lessons

Teaching order, not book order. Each unit ends with something that works on the boat or the robot. In the last column a plain section number is taught in full, `~` is short, `^` is overview only, and G numbers are the gap fills above. Book codes: AM Åström & Murray, LA Labbe, BF Barfoot, TH Thrun, LP Lynch & Park, GE Géron, BI Bishop, WI Wilson, IN Insaurralde, FD Ferreira & Dias.

The Maths On-Ramp (`math`) comes before this module and is being built unit by unit (see `authoring/math/`). Unit 5 was made before it, so it teaches the eigenvalues it needs. Units 7 to 9 can build on the maths units on belief and on the bell curve.

<!-- outline:start -->

#### Unit 1: The autonomy loop

The map for everything after it: what a boat has to sense, estimate, decide and do, and why feedback is the trick. 6 lessons, 88 minutes.

| Lesson | Min | You can... | Level | Covers |
|---|---|---|---|---|
| 1. What makes a boat autonomous | 14 | Trace one decision of the boat through sense, estimate, decide and act | understand | AM 1.3 1.8~ · TH 1.1 1.2 1.3~ 1.4~ · IN 1.1 1.2~ 1.3~ 2.1~ |
| 2. Feedback and feedforward | 15 | Say what each can and cannot fix, and pick one for a given disturbance | understand | AM 1.1 1.2 1.5 |
| 3. Why feedback works | 15 | Compute how loop gain shrinks a disturbance and a modelling error | apply | AM 2.1 2.3 2.5 1.4~ |
| 4. What feedback costs | 14 | Explain how delay, noise and high gain turn feedback against you | understand | AM 1.5 2.6 |
| 5. On-off, P, PI and PID | 15 | Predict the steady error and the response of each simple controller | understand | AM 1.6 2.3 |
| 6. Follow a target, switch modes | 15 | Turn a wanted speed and damping into PI gains, and draw the logic that switches controllers | apply | AM 1.7 2.4 |

#### Unit 2: Frames, pose and motion

Every later unit says where something is relative to something else. Get the frames wrong and nothing else works. 15 lessons, 214 minutes.

| Lesson | Min | You can... | Level | Covers |
|---|---|---|---|---|
| 1. Configurations and degrees of freedom | 13 | Count the degrees of freedom of a boat, a gripper and a wheeled robot | apply | LP 1~ 2.1 2.2 2.3 |
| 2. What a vehicle cannot do | 12 | Tell a position constraint from a velocity constraint, and spot an underactuated vehicle | understand | LP 2.4 2.5 |
| 3. Rotating a frame in the plane | 14 | Move a sensor reading from the boat frame to the world frame | apply | LP 3.1 · BF 6.1 |
| 4. Rotation matrices in 3-D | 14 | Build, check, combine and invert rotation matrices | apply | LP 3.2 · BF 6.2 |
| 5. Turn rates and the exponential | 15 | Add up a gyro exactly, and say how far apart two attitudes are | apply | LP 3.2 3.3 · BF 6.2 |
| 6. Euler angles, gimbal lock and quaternions | 14 | Choose a rotation representation and say what it costs | understand | LP B · G3 |
| 7. Homogeneous transforms | 14 | Chain transforms from camera to boat to world | apply | LP 3.3 · BF 6.3 |
| 8. Twists and wrenches | 13 | Describe a motion and a force in one six-number form | understand | LP 3.3 3.4 A~ |
| 9. North-east-down, body, heading and course | 15 | Separate heading, course and sideslip when a current is running | apply | G3 G4 |
| 10. From latitude and longitude to metres | 15 | Turn a GPS fix into metres north and east of home, and say when a flat Earth stops being good enough | apply | G3 |
| 11. Wheels and odometry | 15 | Turn wheel counts into a pose and explain how the error grows | apply | LP 13.1 13.2~ 13.3 13.4 13.5~ |
| 12. Paths for a robot that can’t slide | 15 | Plan a path a car or boat can really drive, and steer onto it | apply | LP 13.3 |
| 13. Cameras, range sensors and inertial sensors | 15 | Write what each sensor measures as a function of the pose | understand | BF 6.4 · FD 2.1~ 2.2 2.3 |
| 14. Arms: reach, speed and force | 15 | Say what an arm can reach, how fast and how strongly, and which chapter answers which question | remember | LP 4^ 5^ 6^ 7^ 8^ 9^ 11^ C^ D^ |
| 15. Finding a way, and holding on | 15 | Choose a kind of planner and a kind of grasp, and say what each promises | understand | LP 10^ 12^ 13.5~ |

#### Unit 3: Staying upright

Autonomy is no use on a boat that capsizes. This is the smallest amount of naval architecture that keeps the hull honest. 15 lessons, 210 minutes.

| Lesson | Min | You can... | Level | Covers |
|---|---|---|---|---|
| 1. Why boats float | 14 | Find the draught of a loaded hull from Archimedes | apply | WI 3.1 3.2 3.3 3.4 3.5 |
| 2. A hull in numbers | 13 | Compare hulls by their coefficients and Froude number, and run the design loop | apply | WI 1.1^ 1.2^ 1.3^ 1.4~ 1.5 1.6~ 1.7 1.8~ |
| 3. Where the weight acts | 13 | Find the centre of gravity of a boat from its parts, and how it moves | apply | WI 2.1 2.2 2.3 2.4 2.5 2.6 2.7 2.8 2.9 |
| 4. The metacentre | 15 | Compute GM and the righting moment of a simple hull, and say where BM comes from | apply | WI 5.8 5.9 8.1 · G3 |
| 5. Beam, and why two hulls | 14 | Predict what beam and hull spacing do to GM | apply | WI 5.6 8.2 8.3~ 8.4 8.5 8.6~ |
| 6. Loading and trim | 15 | Find sinkage, trim and GM after loading, and load a boat within limits | apply | WI 5.4 5.5 5.7~ 7.1 7.2 7.3 7.4 7.5~ |
| 7. Loose water, hanging loads and touching bottom | 15 | Work out what loose water, a hanging load and the ground take off GM | apply | WI 7.6~ 7.7^ 8.7 · G3 |
| 8. Leaning: shifted weight and loll | 14 | Predict the lean from a shifted weight, and tell loll from an off-centre load | apply | WI 9.1 9.2 9.3 |
| 9. The righting lever at large angles | 14 | Read a GZ curve and say which change helps most | analyse or create | WI 10.1 10.2 10.3~ |
| 10. Gusts, energy and the rules | 15 | Find how far a gust throws a boat, and check a curve against the IMO limits | apply | WI 10.4 · G3 |
| 11. Measuring a real hull: Simpson’s rule | 14 | Find area, volume and BM of a real hull from measurements | apply | WI 4.1 4.2 4.3~ 5.1 5.2 5.3 6.1 6.2 6.3~ 6.4~ |
| 12. The inclining test | 13 | Plan an inclining test and find KG from its readings | apply | WI 7.8 |
| 13. Roll period: stability with a stopwatch | 14 | Time how a hull rolls and say what a slower roll means for its GM | apply | G3 |
| 14. Flooding | 13 | Find how a flooded boat floats, and where foam and walls must go | apply | WI 11.1 11.2 11.3~ 11.4~ 11.5~ 11.6~ 11.7 |
| 15. Launching, and how ships capsize | 14 | Name what can go wrong at a launch and in waves, and what the newest rules check | understand | WI 12.1~ 12.2~ 13.1~ 13.2~ 13.3^ 13.4~ 14.1 14.2~ 14.3^ · G17 |

#### Unit 4: Signals

Every sensor on the boat is a sampled, noisy signal. Filters fix some of that and charge you in delay. 18 lessons, 249 minutes.

| Lesson | Min | You can... | Level | Covers |
|---|---|---|---|---|
| 1. From wave to numbers | 13 | Choose a sample rate from the sampling theorem | apply | G1 |
| 2. The wheel that turns backwards | 15 | Predict the false frequency when the rate is too low, and stop it at the sensor | apply | G1 · AM 8.5~ |
| 3. Noise, and what averaging buys | 14 | Work out what averaging buys, and when it buys nothing | apply | G1 |
| 4. Precise is not the same as right | 14 | Tell noise from bias and rounding, and pick the cure | apply | G1 |
| 5. Take it apart, put it back | 13 | Test a system for linearity and use superposition | understand | G1 |
| 6. Convolution by hand | 14 | Convolve two short signals by hand, both ways | apply | G1 |
| 7. Weights with a job | 13 | Read what a filter does from its weights | apply | G1 |
| 8. Finding the echo | 13 | Find a known shape in noise by correlation | apply | G1 |
| 9. Any wave is a sum of sines | 14 | Explain the DFT as matching against sines | understand | G1 |
| 10. What the axes say | 13 | Turn FFT output into hertz and sizes | apply | G1 |
| 11. Leakage and windows | 13 | Spot leakage and choose a window | analyse or create | G1 |
| 12. Spectra in the real world | 15 | Plan a measurement and read a machine from its spectrum | analyse or create | G1 |
| 13. What a filter is for | 13 | Decide which response to judge a filter by | understand | G1 · AM 9.6~ |
| 14. The moving average | 14 | Choose the length of an average and state its price | apply | G1 |
| 15. The sharp knife: windowed sinc | 14 | Design a filter that separates two frequencies | apply | G1 |
| 16. One line of code | 15 | Design one-line low-pass, high-pass and notch filters | apply | G1 |
| 17. The price is delay | 15 | Turn filter delay into lag and choose a filter for a loop | analyse or create | G1 · AM 10.4~ 14.1~ |
| 18. Two bad sensors, one good angle | 14 | Blend a gyro and an accelerometer, and choose the share | apply | G1 G19 |

#### Unit 5: Models that move

Control and filtering both need a model. This unit builds one, tests whether it is stable and makes it linear. 18 lessons, 249 minutes.

| Lesson | Min | You can... | Level | Covers |
|---|---|---|---|---|
| 1. What a state is | 13 | Say what has to be in a system's state, and test whether it's enough | understand | AM 3.1 |
| 2. Writing down a boat | 14 | Write a boat as a state-space model with A, B, C and D | apply | AM 3.2 |
| 3. Simulate it, step by step | 14 | Simulate a model with Euler steps and choose the step length | apply | AM 3.2 |
| 4. Physics into a model | 14 | Build a model from balances of mass, momentum and energy | apply | AM 3.1 3.4~ 4.1 |
| 5. Data into a model | 15 | Get stiffness, mass, damping and time constant from a push test | apply | AM 3.3 |
| 6. Where a model stops being true | 13 | Give the range in size and speed over which a model holds | apply | AM 3.1 3.3 |
| 7. The same maths in other worlds | 14 | Recognise the same models in circuits, computers, medicine and populations | remember | AM 4.2~ 4.3^ 4.4^ 4.5^ 4.6^ 4.7^ |
| 8. A map of every motion | 13 | Read a phase portrait | understand | AM 5.1 5.2 |
| 9. Where it can rest | 13 | Find resting points and limit cycles | apply | AM 5.2 4.7^ |
| 10. Stable, or only balanced | 13 | Tell stable, asymptotically stable and unstable apart | apply | AM 5.3 |
| 11. Two numbers that decide | 15 | Decide local stability from eigenvalues | apply | AM 5.3 |
| 12. Modes: fast and slow | 13 | Split a motion into modes and predict it from its eigenvalues | apply | AM 6.1 6.2 |
| 13. From one tick to the next | 14 | Turn a smooth model into an exact one from tick to tick | apply | AM 6.2 6.3 |
| 14. Energy that only falls | 15 | Use an energy-like function to prove stability and to design a controller | apply | AM 5.4 |
| 15. How far, and how much | 14 | Find a region of attraction and the point where a system tips | apply | AM 5.5 |
| 16. Four numbers from one step | 13 | Read rise time, overshoot, settling time and steady state, and foretell them from eigenvalues | apply | AM 6.3 2.2 |
| 17. Shake it and watch | 14 | Read gain, lag, peak and bandwidth from a frequency response | apply | AM 6.3 2.2 |
| 18. A straight-line boat | 15 | Linearise a nonlinear model about a cruising speed and say where it breaks | apply | AM 6.4 |

#### Unit 6: Frequency and PID

PID runs most of the world, including your heading autopilot. This is how to design it instead of guessing. 27 lessons, 392 minutes.

| Lesson | Min | You can... | Level | Covers |
|---|---|---|---|---|
| 1. One number for every signal | 14 | Say what a transfer function is, and use it on one signal | understand | AM 9.1 9.2 |
| 2. Read it off the equation | 15 | Go between a differential equation and a transfer function | apply | AM 9.2 |
| 3. Algebra instead of calculus | 14 | Use the Laplace transform to find a response and where it ends | apply | AM 9.3 |
| 4. Boxes that multiply | 15 | Reduce a loop to one transfer function | apply | AM 9.4 |
| 5. Poles and zeros | 15 | Read a system from its poles and zeros, and spot what cancelling hides | apply | AM 9.5 |
| 6. Two curves, one system | 14 | Read gain and lag off a Bode plot | apply | AM 9.6 |
| 7. Sketch it with a ruler | 15 | Sketch a Bode plot from its corners | apply | AM 9.6 |
| 8. Let the boat draw it | 14 | Get a model, delay included, from a frequency test | apply | AM 9.6 |
| 9. Where the swinging comes from | 14 | Explain how gain and delay together make a loop swing | understand | AM 10.1 |
| 10. Around minus one | 15 | Judge a closed loop with the Nyquist curve | apply | AM 10.2 |
| 11. How much can go wrong? | 15 | Find the gain, phase, delay and stability margins | apply | AM 10.3 |
| 12. Steep means late | 14 | Say why gain can’t fall steeply, and what a wrong-way start costs | analyse or create | AM 10.4 |
| 13. Swinging that feeds itself | 14 | Predict the swing of an on-off loop, and say when gains can’t build up | apply | AM 10.5 |
| 14. P, I and D at work | 14 | Predict how each term changes the response | understand | AM 11.1 |
| 15. Choose the poles, get the gains | 15 | Work out I and PI gains for a first-order boat | apply | AM 11.2 |
| 16. A heading autopilot | 15 | Work out PD and PID gains for a boat that turns | apply | AM 11.2 |
| 17. Push it, then tune it | 15 | Tune from a push test and check the margins | apply | AM 11.3 |
| 18. Make it swing, then tune it | 14 | Tune from a relay test, and choose between the methods | analyse or create | AM 11.3 |
| 19. When the motor is flat out | 14 | Explain windup and add anti-windup | apply | AM 11.4 |
| 20. PID for the real world | 15 | Filter the D, weigh the target, and switch without a kick | apply | AM 11.4 11.5 |
| 21. PID in twenty lines | 15 | Write a PID that runs on a computer | apply | AM 11.5 |
| 22. Four curves to judge a loop | 15 | Read the four sensitivities and say what a controller costs | analyse or create | AM 12.1 12.2 |
| 23. Bend the loop into shape | 15 | Shape a loop with lead and lag | analyse or create | AM 12.3 |
| 24. Watch the poles move | 14 | Read a root locus and choose a gain from it | apply | AM 12.5 |
| 25. A loop inside a loop | 14 | Split a hard problem into a fast and a slow loop | analyse or create | AM 12.6 |
| 26. Wrong model, good loop | 14 | Say how wrong a model may be | analyse or create | AM 13.1 13.2 13.3~ 13.4^ |
| 27. What no controller can do | 15 | Name the limits set by delay, wrong-way starts, falling over and weak motors | analyse or create | AM 14.1 14.2 14.3 14.4~ 14.5~ 14.6 |

#### Unit 7: Belief

A sensor never tells you the truth, only evidence. This unit turns evidence into a belief you can compute, and tells you how far to trust it. 30 lessons, 424 minutes.

| Lesson | Min | You can... | Level | Covers |
|---|---|---|---|---|
| 1. Two wrong answers | 14 | Blend a prediction with a reading by hand, and say why the blend beats both | apply | LA 1^ 2.1 2.2 2.3 2.4 · BF 1^ |
| 2. A filter is a loop | 15 | Pick g and h by where they put the poles, and predict lag and jitter | apply | LA 2.5~ 2.6~ 2.7~ 2.8 2.9 2.10 2.11~ 2.12~ |
| 3. Only evidence | 14 | Tell a certain conclusion from a likely one, and say what noise really is | understand | TH 2.1~ 2.2 · FD 1.1 1.3 · BF 1^ |
| 4. Turn the sensor round | 14 | Get from what a sensor does to what you should believe | apply | TH 2.2 · FD 1.3 · BF 2.1 |
| 5. Rare faults, costly mistakes | 14 | Decide with a belief and the price of each mistake | apply | FD 1.3 1.2~ · TH 2.4 |
| 6. When may you multiply? | 15 | Say when two readings count as two, and repair it when they don't | analyse or create | TH 2.2 · FD 1.2~ 1.3 · BF 2.1 |
| 7. Arrows for "depends on" | 15 | Read a Bayesian network: its product, what is linked, what explains what away | understand | FD 1.5 3.1~ 3.2 |
| 8. What belongs in the state | 13 | Say what a state must hold, and spot what is missing | understand | TH 2.3 |
| 9. Two laws and a belief | 14 | Write a motion law and a sensor law as tables, and name the two beliefs | understand | TH 2.3 · FD 3.2 |
| 10. The Bayes filter by hand | 15 | Run predict and update on a small state, step by step | apply | TH 2.4 · LA 3.1 3.2 3.3 3.4 3.5 3.6 |
| 11. Why the filter is right | 14 | Derive the filter from Bayes, total probability and Markov | analyse or create | TH 2.4 2.7^ |
| 12. When the past leaks in | 14 | Spot a broken Markov assumption, and repair it | analyse or create | TH 2.4 · LA 3.7 |
| 13. A world in boxes | 14 | Turn a smooth belief into cells, and choose their size | apply | TH 4.1 2.5 · LA 3.8 |
| 14. Found by the depth | 14 | Localise a boat with nothing but a depth sounder and a map | apply | TH 4.1 · LA 3.6 |
| 15. The grid filter in code | 15 | Write predict and update, and test them | analyse or create | LA 3.4 3.5 3.6 · TH 4.1 |
| 16. Small boxes, big bill | 13 | Estimate the cost of a grid, and cut it down | understand | TH 4.1 · LA 3.9 |
| 17. Is anything there? | 14 | Add up evidence in log odds with an inverse model | apply | TH 4.1 |
| 18. How sure, in bits | 14 | Measure doubt as entropy | apply | FD 1.4 · BF 2.1 · TH 2.2 |
| 19. Where to look next | 14 | Choose the look that is worth most | analyse or create | FD 1.4 · BF 2.1 |
| 20. How far apart are two beliefs? | 14 | Measure the price of a wrong belief | apply | FD 1.4 · BF 2.1 |
| 21. One bell for everything? | 14 | Say why robots love the bell, and when it is the wrong shape | understand | LA 5.1 5.2 5.3 5.4~ 5.5 5.6~ 5.7~ · BF 2.2 · TH 2.5 |
| 22. Multiply bells, add information | 14 | Derive the product of bells, and fuse with inverse covariances | apply | LA 6.3 · BF 2.2 |
| 23. Move a bell | 14 | Push a mean and a covariance through a matrix, and add noise | apply | LA 6.3 · BF 2.2 |
| 24. The error ellipse | 14 | Draw the ellipse of a covariance, and choose its size | apply | LA 7.1~ 7.2 · BF 2.2 |
| 25. Measure one, learn the other | 15 | Correct a hidden quantity through its link to a measured one | analyse or create | BF 2.2 · LA 7.2 |
| 26. Is this reading believable? | 14 | Gate a reading by its Mahalanobis distance | apply | BF 2.2 |
| 27. Round the bend | 14 | Push a bell through a curve, and say when the straight line fails | apply | BF 2.2 |
| 28. Make your own noise | 14 | Draw correlated samples, and test a formula by simulation | analyse or create | BF 2.1 2.2 |
| 29. The best anyone could do | 14 | Bound the error of any estimator, and place beacons by it | analyse or create | BF 2.1 2.2 |
| 30. A belief about a whole line | 14 | Read and steer a Gaussian process | understand | BF 2.3 2.4~ |

#### Unit 8: The Kalman filter

The centre of the module. You should be able to derive it on a blank page and code it from nothing. 32 lessons, 452 minutes.

| Lesson | Min | You can... | Level | Covers |
|---|---|---|---|---|
| 1. The weight of the catch | 14 | Run predict and update by hand, for one number | apply | LA 6.1 6.2 |
| 2. The gain weighs two doubts | 14 | Work out the gain, and say what it means | apply | LA 6.2 6.7 |
| 3. Where it settles | 14 | Predict the gain a filter ends up with, from Q and R | analyse or create | LA 6.6~ 6.10 |
| 4. Think before you tune | 14 | Name the wrong setting from what the filter does | analyse or create | LA 6.10 6.4 |
| 5. Two sensors, and gaps | 14 | Fuse sensors with different rates, and plan readings | apply | LA 6.9 · G2 |
| 6. Design one from scratch | 15 | Choose state, Q and R for a new job, and code it | analyse or create | LA 6.5 6.6~ 6.8 6.11~ |
| 7. Velocity for free | 14 | Explain how a filter estimates what nobody measured | understand | LA 7.3 7.4 |
| 8. A state and its matrix | 14 | Write F for a constant speed, a constant pull, and two axes | apply | LA 7.7~ 8.1~ 8.2 |
| 9. Push the doubt forward | 14 | Predict a covariance with FPFᵀ + Q | apply | LA 8.3 · TH 3.1~ 3.2 |
| 10. What the sensor sees | 14 | Build H and R, and read S | apply | LA 7.7~ 8.3 9.1 |
| 11. The gain with matrices | 14 | Run one full round with matrices by hand | apply | LA 7.5 8.3 · TH 3.2 |
| 12. Five lines, many dialects | 13 | Write the five equations, in anybody's letters | remember | LA 7.5 7.9~ 8.2 B~ · TH 3.2 · BF 3.3 |
| 13. Derive it from Bayes | 15 | Get the filter from two bells and a product | analyse or create | TH 3.2 · BF 3.3 |
| 14. Derive it from the error | 15 | Get the gain by making the error smallest | analyse or create | BF 3.3 · AM 8.4 · G2 |
| 15. Nobody does better? | 14 | Say under which conditions the filter is best, and among what | analyse or create | BF 3.3 · AM 8.4 |
| 16. The filter is an observer | 14 | Work with the settled gain, and find its poles | apply | AM 8.4 · BF 3.3 · LA 6.7 · G2 |
| 17. Where Q comes from | 14 | Turn an unknown push into Q | apply | LA 8.4 · G2 |
| 18. Noise between the ticks | 14 | Choose a Q that survives a new tick length | apply | LA 8.4 · G2 |
| 19. What R hides | 14 | Get R from a log or a data sheet, and repair coloured noise | apply | G2 · LA 9.1 |
| 20. The first minute | 13 | Start a filter without a jump | apply | LA 6.10 9.2 · G2 |
| 21. How many derivatives? | 14 | Match the order of the filter to the motion | analyse or create | G2 · LA 9.2 |
| 22. The current nobody measures | 14 | Feed in commands, and estimate what is left | analyse or create | G2 · LA 8.2 · AM 8.4 |
| 23. The filter in NumPy | 15 | Code the filter and test it | analyse or create | LA 7.6 7.8 7.9~ 7.14~ 9.3 A~ |
| 24. When the numbers break | 14 | Keep P healthy, and update without an inverse | apply | G2 · LA 7.14~ |
| 25. Read the ellipse | 14 | Read a filter's state of mind from P | apply | LA 7.12 7.13~ 7.11 |
| 26. Is my filter lying? | 15 | Judge a filter by its surprises alone | analyse or create | LA 7.10 7.11 · G2 · AM 8.4 |
| 27. A thousand trips | 14 | Judge a filter against a known truth | analyse or create | BF 3.3 · G2 |
| 28. Follow the throw | 14 | Track a thrown ring, and test the prediction first | apply | LA 9.4 9.5 |
| 29. Bad readings, lost tracks | 14 | Gate, count misses, start and end a track | analyse or create | LA 9.5 · G2 |
| 30. Look back | 14 | Smooth a finished trip, or one a few ticks old | apply | BF 3.2 · G2 |
| 31. All at once | 14 | See a whole trip as one least-squares problem | understand | LA 4^ · BF 3.1 3.2 3.4~ |
| 32. The information form | 15 | Say when to carry the inverse of P instead | understand | TH 3.4 3.5~ · BF 3.3 |

#### Unit 9: Nonlinear fusion on the boat

Real sensors are nonlinear, biased and sometimes wrong. This unit builds the GPS, compass and gyro filter for your boat. 39 lessons, 553 minutes.

| Lesson | Min | You can... | Level | Covers |
|---|---|---|---|---|
| 1. A bend moves the average | 14 | Show what a bent rule does to a bell, and by how much a straight-line filter is off | understand | LA 10.1 10.2 12.1 · BF 4.1 · G2 |
| 2. The top isn’t the middle | 14 | Tell the most likely value from the average, and say which one a filter reports | analyse or create | BF 4.1 |
| 3. A ruler at every tick | 14 | Run an extended Kalman filter for one number | apply | LA 10.3 12.3 · TH 3.3 · BF 4.2 |
| 4. The slope of a sensor | 15 | Write H for a distance, a bearing and a speed | apply | LA 10.3 12.2 · TH 3.3 · G2 |
| 5. One fix off a landmark | 14 | Run a whole update on a distance and a bearing | apply | LA 12.2 · TH 3.3 · G2 |
| 6. A boat that turns | 15 | Predict a curved motion, with the noise where it really enters | apply | TH 3.3 · BF 4.2 · G2 |
| 7. The bent filter in NumPy | 15 | Write the extended filter, and test its slopes against the bent rule | analyse or create | LA 10.3 · G2 |
| 8. When the ruler lies | 14 | Say beforehand when the straight line fails, and what helps | analyse or create | TH 3.3 · BF 4.2 · LA 12.2 |
| 9. Lay the ruler again | 14 | Repeat the update until it stands on the top | apply | BF 4.2 |
| 10. Halfway between 359° and 1° | 14 | Subtract and average angles without falling off the edge | apply | G2 |
| 11. Three ways to know your heading | 14 | Choose heading sensors by how each one fails | analyse or create | G3 G12 |
| 12. Drive a circle, fix the compass | 14 | Calibrate a compass from one full turn | apply | G3 G12 |
| 13. A gyro that drifts | 14 | Put the gyro’s bias into the state | apply | BF 5.1 · G3 |
| 14. Can it be found at all? | 14 | Check whether an extra unknown leaves a trace of its own | analyse or create | BF 5.1 |
| 15. What goes into the boat’s filter? | 14 | Choose state, inputs and readings for a real boat | analyse or create | LA 12.3 · G2 G3 G12 |
| 16. The boat’s filter, running | 15 | Run GNSS, compass and gyro together, through gaps and a turn past north | analyse or create | LA 12.3 · G2 G3 |
| 17. The antenna isn’t the boat | 14 | Correct for the antenna’s place and for late readings | apply | G3 · BF 4.2 |
| 18. Ask a few points | 14 | Send chosen points through a bend, for one number | apply | LA 11.1 11.2 · BF 4.2 · G2 |
| 19. Points in every direction | 14 | Place and weigh points for a whole covariance | apply | LA 11.1 11.3~ · G2 |
| 20. The unscented filter | 15 | Run a full round without a single slope | apply | LA 11.3~ 11.4 · BF 4.2 · G2 |
| 21. Ruler or points? | 14 | Compare two filters fairly | analyse or create | BF 4.2 · G2 · LA 12.2 |
| 22. A swarm of guesses | 14 | Run predict and weigh with particles | apply | TH 4.2 · BF 4.2 · G2 |
| 23. Who gets copied? | 14 | Resample, and count how many guesses still matter | apply | TH 4.2 · BF 4.2 · G2 |
| 24. Why weights are allowed | 14 | Explain importance sampling, and get a weight from two curves | understand | TH 4.2 · G2 |
| 25. When the swarm goes blind | 14 | Spot starvation and false certainty, and cure them | analyse or create | TH 4.2 4.3~ · BF 4.2 · G2 |
| 26. Which filter for this job? | 14 | Defend a choice of filter for a sensor set and a computer | analyse or create | BF 4.2 4.3~ · TH 3.3 4.3~ |
| 27. Which buoy was that? | 14 | Match readings to landmarks, all together | apply | BF 5.2 |
| 28. Let two decide, the rest vote | 14 | Throw out wrong readings with RANSAC | apply | BF 5.3 |
| 29. Don’t believe the loud ones | 14 | Weigh a reading down by how far off it is | apply | BF 5.3 |
| 30. Learn the noise on the way | 14 | Estimate R from a log, or while driving | apply | BF 5.3~ · G2 |
| 31. You can’t add two attitudes | 14 | Explain why a filter needs special care with rotations | understand | BF 7.1~ 7.2~ · G13 |
| 32. Small turns lie flat | 15 | Use the exponential map to shake and average rotations | apply | BF 7.1 7.2 · G13 |
| 33. Uncertain turns | 14 | Push doubt through a rotation, and join two uncertain ones | apply | BF 7.3 |
| 34. The banana, straightened | 14 | Describe the doubt of a pose where it is a plain bell | apply | BF 7.1 7.3 |
| 35. A box that only feels | 14 | Predict how fast an inertial sensor alone goes astray | understand | G3 G13 |
| 36. Estimate the error, not the thing | 15 | Explain and lay out an error-state filter | analyse or create | BF 7.2 7.3 · G3 G13 |
| 37. One cloud onto another | 14 | Lay two sets of points on top of each other | apply | BF 8.1^ 8.2^ |
| 38. Pull the loop shut | 14 | Spread the error of a closed loop over the whole trip | understand | BF 4.3~ 8.3^ |
| 39. Everything at once, and fast | 14 | Say which large problem is which, and why it can be solved at all | understand | BF 4.3~ 4.4^ 9^ 10^ A^ |

#### Unit 10: State feedback and observers

When one PID per output is not enough: use the whole state, estimate what you cannot measure, and make the trade-off explicit. 34 lessons, 474 minutes.

| Lesson | Min | You can... | Level | Covers |
|---|---|---|---|---|
| 1. What can you steer? | 14 | Say which states a push can reach, and which it can hold | apply | AM 7.1 |
| 2. The kick and its echo | 14 | Test with B, AB, A²B whether a model can be steered | apply | AM 7.1 |
| 3. Two loads on one trolley | 14 | Explain why a state is out of reach, and what helps | analyse or create | AM 7.1 |
| 4. A chain of integrators | 14 | Rewrite a model so its own polynomial stands in the first row | apply | AM 7.1 |
| 5. Feed back everything | 14 | Compute the gains of a state feedback for poles you choose | apply | AM 7.2 |
| 6. Arrive exactly | 14 | Work out the gain for the wish, also around a working point | apply | AM 7.2 |
| 7. Any poles you like | 14 | Place poles for any reachable model, and say when it fails | apply | AM 7.2 |
| 8. What you ask for, you pay for | 14 | Turn a rise time and an overshoot into poles, and check the thrust | apply | AM 7.3 |
| 9. The slow pair sets the pace | 14 | Place four poles: a quick pair and a slow pair | analyse or create | AM 7.3 |
| 10. An error that adds up | 14 | Add an integral to a state feedback and choose its gains | apply | AM 7.4 |
| 11. When may you add an integral? | 13 | Say which steady pushes an integral removes, and when it can’t be placed | understand | AM 7.4 |
| 12. Put a price on it | 14 | Find the cheapest gain for one number | understand | AM 7.5 |
| 13. Where the best gain comes from | 14 | Derive the best gain, and say what it costs | understand | AM 7.5 |
| 14. Fair prices | 14 | Choose the prices from the largest values you would accept | analyse or create | AM 7.5 |
| 15. The best gain, tick by tick | 14 | Compute the best gain in code, for several motors at once | analyse or create | AM 7.5 |
| 16. What can you know? | 14 | Test whether a set of sensors reveals the whole state | apply | AM 8.1 |
| 17. Blind spots | 14 | Find what a sensor set cannot see, and the manoeuvre that shows it | analyse or create | AM 8.1 |
| 18. Steering and seeing are mirror images | 13 | Turn a steering problem into a seeing problem, and back | understand | AM 8.1 8.2 |
| 19. A copy that listens | 14 | Design an observer for poles you choose | apply | AM 8.2 |
| 20. How hard should it listen? | 14 | Weigh a quick observer against a noisy one | analyse or create | AM 8.2 |
| 21. Steer by the estimate | 14 | Combine an observer with a state feedback, and say why both can be designed alone | understand | AM 8.3 |
| 22. Four kinds of state | 14 | Sort the states of a system by what reaches them and what sees them | understand | AM 8.3 |
| 23. What separation doesn’t promise | 14 | Say what can go wrong with feedback from an estimate, and test for it | analyse or create | AM 8.3 |
| 24. Kalman picks the gain | 14 | Compute an observer gain from the noise | apply | AM 8.4 |
| 25. When does a filter settle? | 14 | State exactly when the gain settles, and when the error stays bounded | understand | AM 8.4 |
| 26. The best of both | 14 | Join the best gain and the best observer, and judge a second sensor | analyse or create | AM 8.4 |
| 27. Plan first, correct later | 14 | Split a controller into a plan and a correction | understand | AM 8.5 |
| 28. Read the thrust off the path | 14 | Compute states and orders from a planned path | apply | AM 8.5 |
| 29. Give the push a name | 14 | Estimate a steady push or a swell, and cancel it | apply | AM 8.4 8.5 |
| 30. Gains that follow the speed | 14 | Schedule gains with speed, and say where that ends | apply | AM 8.5 |
| 31. The controller in code | 14 | Write observer and feedback as a loop that runs on time | analyse or create | AM 8.5 |
| 32. See the gust coming | 13 | Cancel a push that you can measure | apply | AM 12.4 |
| 33. What you can’t undo | 14 | Say when a model can’t be inverted, and what to do instead | understand | AM 12.4 |
| 34. One boat, from start to finish | 15 | Design, test and defend a whole controller | analyse or create | AM 7.3 8.3 8.5 |

#### Unit 11: Where am I? Localisation and maps

GPS drops out under bridges and beside tall quays. This unit covers finding the pose from sensors and a map. 41 lessons, 525 minutes.

| Lesson | Min | You can... | Level | Covers |
|---|---|---|---|---|
| 1. Three numbers for a place | 14 | Say what a motion model is, and why its noise should be too large | understand | TH 5.1~ 5.2 |
| 2. Shake the order, not the place | 14 | Sample where a boat may be after a noisy order | apply | TH 5.3 |
| 3. Could it have got there? | 13 | Judge a move by the order it would have needed | apply | TH 5.3 |
| 4. Turn, go, turn | 15 | Take a piece of log apart and sample with it | apply | TH 5.4 · LP 13.4~ |
| 5. Not through the quay | 12 | Bring the map into the motion model | understand | TH 5.5 |
| 6. One reading, many worlds | 13 | Tell forward from inverse sensor models | understand | TH 6.1 6.2 · FD 2.5 2.6~ |
| 7. Four reasons for a distance | 14 | Break a range reading into its four causes | understand | TH 6.3 |
| 8. Let the log set the numbers | 13 | Fit a sensor model to a log | apply | TH 6.3 |
| 9. A whole sweep at once | 14 | Score a sweep without getting too sure | apply | TH 6.3 6.7 |
| 10. A soft map | 13 | Score a sweep with a likelihood field | apply | TH 6.4 |
| 11. Lay the small map on the big one | 12 | Match a small map to a large one | understand | TH 6.5~ |
| 12. A buoy, a distance, a bearing | 13 | Turn a sighting of a landmark into poses | apply | TH 6.6 6.7 |
| 13. Three ways to be lost | 12 | Classify a localisation problem | understand | TH 7.1~ 7.2 |
| 14. Three gates | 14 | Follow the belief of a Markov localiser by hand | apply | TH 7.3 7.4 |
| 15. Big squares, stuck boat | 13 | Choose the size of the squares and count the work | apply | TH 8.1~ 8.2 |
| 16. Buoys with names | 13 | Localise with an EKF, landmark by landmark | apply | TH 7.5 |
| 17. Whose light is that? | 13 | Match landmarks by surprise, and know when not to | apply | TH 7.6 7.8 |
| 18. Two stories at once | 12 | Carry several hypotheses until the readings decide | understand | TH 7.7~ |
| 19. A swarm in the harbour | 13 | Run Monte Carlo localisation | apply | TH 8.3 |
| 20. How many guesses? | 12 | Choose the number of particles | apply | TH 8.3 |
| 21. Too good a sensor | 11 | Explain why a sharp sensor can kill the swarm | understand | TH 8.3 |
| 22. Somebody carried her off | 13 | Detect a wrong belief and recover from it | analyse or create | TH 8.3 |
| 23. People on the quay | 12 | Leave out readings that somebody stood in the way of | apply | TH 8.4 |
| 24. Which way for which harbour? | 12 | Choose and test a localisation method | analyse or create | TH 7.8 8.5 |
| 25. Ten thousand yes-or-no questions | 14 | Update a grid map in log odds | apply | TH 9.1 9.2 · FD 3.4 |
| 26. What one beam says | 13 | Use and learn an inverse sensor model | apply | TH 9.2 9.3~ |
| 27. The door that vanished | 11 | Say what is lost when squares are treated one by one | understand | TH 9.4~ |
| 28. Two sensors, two maps | 11 | Join maps of sensors that see different things | apply | TH 9.2 · FD 2.5 |
| 29. Things that move | 11 | Give the squares of a map a speed | understand | FD 3.3~ 3.4 |
| 30. Rooms and roads | 11 | Compare grids with maps of places | understand | FD 2.4 |
| 31. Hen and egg | 12 | Explain why mapping and localising must be solved together | understand | TH 10.1 |
| 32. One table for everything | 15 | Work out EKF SLAM on a line by hand | apply | TH 10.2 |
| 33. An old friend repairs everything | 12 | Say what a closed loop does to boat and map | apply | TH 10.2 10.3 |
| 34. Ghosts on the chart | 12 | Keep a landmark map free of ghosts and twins | apply | TH 10.3 |
| 35. Springs instead of doubts | 13 | Solve a small map as a net of springs | apply | TH 11^ |
| 36. Forgetting costs links | 11 | Explain what an online filter loses by forgetting poses | understand | TH 12^ |
| 37. Take turns | 13 | Describe EM mapping, step-by-step mapping and closing a ring | understand | TH 13^ 14^ |
| 38. What does a mistake cost? | 13 | Turn a belief and a price list into a decision | apply | FD 5.1~ 5.2 |
| 39. A plan for every place | 15 | Work out a policy by value iteration | apply | TH 15^ · FD 5.3~ |
| 40. Look first, or go? | 14 | Work out what a look is worth before taking it | apply | TH 16^ |
| 41. The long way is safer | 14 | Plan a way that keeps the doubt small | analyse or create | TH 16^ · FD 5.4^ 5.5^ |

#### Unit 12: Guidance, navigation and control at sea

Where control and estimation meet your hull. None of the books here covers this, so it rests on Fossen’s handbook slides and other gap fills. 39 lessons, 542 minutes.

| Lesson | Min | You can... | Level | Covers |
|---|---|---|---|---|
| 1. Where to, where am I, what to push? | 13 | Split a boat’s job into guidance, navigation and control, and pick the freedoms that matter | understand | G3 G4 |
| 2. The water she takes along | 13 | Explain added mass and predict the slower start it causes | understand | G3 G4 |
| 3. What holds her back | 13 | Work out a top speed from linear and quadratic drag | apply | G3 G4 |
| 4. A boat in the bathtub | 14 | Scale a model test to full size with the Froude number | apply | G3 |
| 5. Broadside, all by herself | 13 | Explain the Munk moment and read a three-freedom model | understand | G3 G4 |
| 6. Does she hold her line? | 14 | Judge straight-line stability from four coefficients | apply | G3 G4 |
| 7. Two numbers for a turn | 13 | Predict a turn from K and T | apply | G3 G4 |
| 8. When two numbers aren’t enough | 13 | Say when the second-order model is needed, and scale K and T with speed | understand | G4 |
| 9. First the wrong way | 14 | Describe the phases of a turn, the drift angle and the pivot point | understand | G3 G4 |
| 10. How much room does a turn take? | 14 | Read a turning circle and plan the room for a turn | apply | G3 G4 |
| 11. One push, two numbers | 14 | Fit K and T to a turning test from your logs | analyse or create | G4 G5 |
| 12. Left, right, left | 14 | Run a zigzag test and read overshoot, K and T from it | apply | G3 G4 |
| 13. Let go and see | 13 | Diagnose an unsteady boat with a pull-out and a spiral test | analyse or create | G3 G4 |
| 14. How quick may the helm be? | 14 | Choose heading gains from K, T and the largest rudder order | apply | G4 · AM 11.2~ |
| 15. A rudder can’t jump | 13 | Predict what angle and rate limits do to a heading loop | apply | G4 |
| 16. Ask only for what she can do | 14 | Shape a heading command the boat can follow | apply | G4 · AM 12.4~ |
| 17. Tell her in advance | 15 | Add feedforward for the turn and for the wind | apply | G4 · AM 12.4~ |
| 18. How far off the line? | 13 | Compute along-track and cross-track error by a rotation | apply | G4 |
| 19. Aim at a point ahead | 14 | Compute the desired course from cross-track error and lookahead | apply | G4 |
| 20. How far ahead should she look? | 14 | Choose a lookahead distance that fits the autopilot | analyse or create | G4 |
| 21. When to turn for the next one | 13 | Choose a switching distance from speed and turning radius | apply | G4 |
| 22. Round the corner | 14 | Find the shortest path with a limited turning radius, and say what it asks of the boat | apply | G4 |
| 23. Pointing isn’t going | 14 | Find the heading that holds a course in a current | apply | G4 G15 |
| 24. The gap that stays | 15 | Explain the steady offset a current causes and remove it with an integral | analyse or create | G4 G15 |
| 25. Let her learn the drift | 14 | Estimate the crab angle on the way, and compare it with the integral | analyse or create | G4 |
| 26. Catch a drifting bottle | 13 | Choose a law for meeting a moving target | apply | G4 |
| 27. A propeller in three curves | 15 | Compute thrust, torque and efficiency from a propeller’s curves | apply | G3 G4 |
| 28. Behind the hull | 14 | Correct for wake and suction, and turn a wished thrust into a motor order | apply | G3 G4 |
| 29. Two motors, two wishes | 14 | Turn a surge force and a yaw moment into two thruster commands | apply | G3 G4 G5 |
| 30. More motors than wishes | 14 | Share a load among many thrusters with weights | apply | G4 |
| 31. What the wind does | 14 | Compute wind forces and moment on a hull | apply | G4 |
| 32. A sea is a sum | 15 | Read a wave spectrum and make a sea from it | understand | G4 |
| 33. How often does she meet a wave? | 14 | Compute the encounter frequency from speed and direction | apply | G4 |
| 34. Let the waves pass | 15 | Say which motion to correct and choose a filter for the rest | analyse or create | G3 G4 |
| 35. Which compass, on which mast? | 14 | Choose heading sensors for a budget | analyse or create | G4 G12 |
| 36. When the signal goes | 14 | Plan for sensor dropouts and false signals | analyse or create | G4 G12 |
| 37. Through the water, over the ground | 14 | Simulate a boat with speeds relative to the water | apply | G4 G5 |
| 38. The whole loop in code | 15 | Run guidance, control and allocation on a simulated Otter | analyse or create | G5 |
| 39. One trip, a hundred times | 15 | Test a guidance system in simulation before it goes on the water | analyse or create | G5 |

#### Unit 13: Rules of the road

The boat shares the water with ferries, fishing boats and tankers. These rules decide who moves, and code has to respect them. 37 lessons, 511 minutes.

| Lesson | Min | You can... | Level | Covers |
|---|---|---|---|---|
| 1. Whose rules? | 13 | Say which rules apply where, and use the rules’ own words | understand | G6 G21 |
| 2. Somebody has to look | 14 | Work out how far a camera sees a boat, and what Rule 5 asks for besides | apply | G6 |
| 3. How fast is safe? | 14 | Choose a speed from stopping distance, sight and closing speed | apply | G6 |
| 4. The light that only gets brighter | 13 | Use the constant-bearing test | apply | G6 |
| 5. How close will she come? | 15 | Compute time and distance of the closest approach by hand | apply | G6 G7 |
| 6. Steady, until it’s too late | 13 | Say how slowly a bearing changes when she’ll pass close | apply | G6 |
| 7. What if her course is a guess? | 14 | Put a doubt on the closest distance and act on it | apply | G6 G20 |
| 8. Early, large, clear | 13 | Judge whether a manoeuvre is early, large and clear enough | apply | G6 |
| 9. Turn or slow down? | 14 | Choose between course and speed for a given meeting | analyse or create | G6 |
| 10. Out of the big ones’ way | 13 | Apply “shall not impede” in a channel | apply | G6 |
| 11. Keep to the right | 13 | Follow Rule 9 in a narrow channel | apply | G6 |
| 12. Straight across the lanes | 13 | Cross a traffic lane with the right heading | apply | G6 |
| 13. The lagoon has its own rules | 14 | Name what Nigeria’s inland rules add and change | apply | G15 G18 G21 |
| 14. Coming up from behind | 13 | Tell overtaking from crossing and act on it | apply | G6 |
| 15. Nose to nose | 12 | Recognise a head-on meeting and act on it | apply | G6 |
| 16. The one on your right | 13 | Decide who gives way when courses cross, and how | apply | G6 |
| 17. Red, green, white | 14 | Read a vessel’s course off her lights | apply | G6 |
| 18. Lights that say “I can’t” | 14 | Name vessels by their lights and shapes | remember | G6 |
| 19. Which rule is it? | 15 | Write a classifier for two-vessel encounters | apply | G6 G7 |
| 20. Stand on, but not forever | 14 | Decide when the stand-on vessel may and must act | analyse or create | G6 G7 |
| 21. Eight minutes off Japan | 15 | Find the decisions that led to a collision | analyse or create | G20 |
| 22. One short, five short | 13 | Give and understand sound signals | remember | G6 |
| 23. Nets, sails and a broken engine | 14 | Order vessels by Rule 18 and settle two sails by Rule 12 | remember | G6 |
| 24. When nobody sees anybody | 14 | Apply Rule 19 when vessels are not in sight of one another | apply | G6 |
| 25. Velocities that end in a crash | 15 | Build a velocity obstacle and use it | apply | G7 |
| 26. When does it matter? | 13 | Cut a velocity obstacle off in time | apply | G7 |
| 27. Half of the water is forbidden | 14 | Turn the encounter classes into forbidden velocities | apply | G6 G7 |
| 28. When her speed is a guess | 13 | Widen a velocity obstacle for what isn’t known | apply | G7 |
| 29. Don’t change your mind every second | 14 | Add hysteresis to a rule selector | apply | G7 |
| 30. Pick the best of 4,096 | 15 | Search a grid of velocities with hard limits and a price | analyse or create | G7 |
| 31. Two ferries at once | 14 | Handle several vessels, and notice when no way is left | analyse or create | G6 G7 |
| 32. She can’t jump to a new speed | 15 | Compare whole plans instead of velocities | analyse or create | G7 |
| 33. A hundred meetings | 14 | Test an avoidance program over all encounters | analyse or create | G7 |
| 34. What has been tried, and what hasn’t | 14 | Name what the research covers and what is open | analyse or create | G7 |
| 35. “Fully COLREGs-compliant” | 14 | Judge a claim that a system follows the rules | analyse or create | G6 G7 |
| 36. Who’s the master on an empty boat? | 14 | Say what the law asks of an uncrewed boat, and what it doesn’t say | analyse or create | G8 G18 G21 |
| 37. Take the watch | 15 | Decide the action in mixed encounters | analyse or create | G6 |

#### Unit 14: Machine learning that holds up

The habits that separate a model that works on your laptop from one that works on the lagoon. 62 lessons, 728 minutes.

| Lesson | Min | You can... | Level | Covers |
|---|---|---|---|---|
| 1. Write the rule, or let it be found? | 12 | Say when a rule is better learned than written, and name task, measure and experience | understand | GE 1.1 1.2 1.3 |
| 2. With answers, or without? | 13 | Match a problem to supervised, unsupervised, self-supervised or reinforcement learning | understand | GE 1.4 |
| 3. A little every day | 13 | Choose between learning once and learning on, and set a learning rate | apply | GE 1.4 |
| 4. Ask the neighbours | 13 | Forecast with nearest neighbours by hand, and compare them with a fitted model | apply | GE 1.4 |
| 5. What bad pictures do | 13 | Name what’s wrong with a set of examples and how to repair it | analyse or create | GE 1.5 |
| 6. Learned by heart | 13 | Tell overfitting from underfitting by two numbers and choose the remedy | analyse or create | GE 1.5 |
| 7. Three piles | 13 | Split data into three piles without twins | apply | GE 1.6 |
| 8. Good at home, bad on the water | 12 | Tell learning by heart from another world with a fourth pile | analyse or create | GE 1.6 |
| 9. What will the number be used for? | 12 | Turn a wish into a task, a baseline and a measure | analyse or create | GE 2.1 2.2 |
| 10. How wrong is wrong? | 12 | Compute MAE and RMSE and choose between them | apply | GE 2.2 |
| 11. Look, then lock the test set away | 13 | Take a first look, then draw a stratified test set | apply | GE 2.3 |
| 12. Does one follow the other? | 12 | Read correlations and plots, and combine features | apply | GE 2.4 |
| 13. Holes in the table | 12 | Fill holes and turn words into numbers | apply | GE 2.5 |
| 14. Metres against grams | 13 | Scale features and bend long tails | apply | GE 2.5 |
| 15. The leak nobody sees | 13 | Find leaks and build a pipeline that can’t leak | analyse or create | GE 2.5 |
| 16. Ten exams instead of one | 12 | Compare models by cross-validation, with average and spread | apply | GE 2.6 |
| 17. Which knob, how far? | 12 | Plan a search over settings: grid, random, halving | apply | GE 2.7 |
| 18. Open the envelope once | 12 | Test once and report the result with its interval | analyse or create | GE 2.7 |
| 19. Models grow old | 12 | Plan how a model is launched, watched and trained anew | analyse or create | GE 2.8 2.9~ |
| 20. 99% right, and useless | 12 | Fill in a confusion matrix and unmask accuracy | apply | GE 3.1~ 3.2 3.3 |
| 21. Found, missed, false alarm | 13 | Compute precision, recall and F1, and say which one matters | apply | GE 3.3 |
| 22. Where do you put the bar? | 12 | Choose a threshold from the cost of each mistake | analyse or create | GE 3.3 |
| 23. The whole curve | 11 | Read a ROC curve and say when it flatters | apply | GE 3.3 |
| 24. Does 80% mean 80%? | 11 | Check whether a stated chance is honest, and correct it | apply | GE 3.3 |
| 25. Plastic, weed or canoe? | 12 | Read a table with many kinds and act on it | apply | GE 3.4 3.5 |
| 26. Two answers at once | 10 | Tell multiclass, multilabel and multioutput apart, and choose the average | understand | GE 3.6~ 3.7~ |
| 27. The line that misses least | 12 | Fit a line in one step and say what it costs | apply | GE 4.1 |
| 28. Downhill in the fog | 12 | Take gradient steps by hand and fix a bad learning rate | apply | GE 4.2 |
| 29. A long, narrow valley | 11 | Explain the zigzag and cure it by scaling | apply | GE 4.2 |
| 30. One picture at a time | 12 | Choose between all, one and a handful of examples per step | apply | GE 4.2 |
| 31. Curves from straight tools | 11 | Fit curves with a straight model and count its columns | apply | GE 4.3 |
| 32. Two curves that tell you | 12 | Diagnose bias or variance from learning curves | analyse or create | GE 4.4 |
| 33. A price on big numbers | 12 | Use ridge regression and choose its price | apply | GE 4.5 |
| 34. Corners make zeros | 12 | Explain why lasso drops features, and when to use it | apply | GE 4.5 |
| 35. Stop in time | 11 | Stop training in time, and explain double descent | apply | GE 4.5 |
| 36. A line that says “probably” | 11 | Turn a weighted sum into a probability and draw the border | apply | GE 4.6 |
| 37. The price of being sure and wrong | 11 | Compute the log loss and its gradient | apply | GE 4.6 |
| 38. Shares that add up to one | 11 | Turn scores into shares with softmax, and into a loss | apply | GE 4.6 |
| 39. Twenty questions | 11 | Follow a decision tree and say how sure a leaf is | understand | GE 5.1 5.2 5.3 |
| 40. Where to cut? | 12 | Compute an impurity and choose a cut as CART does | apply | GE 5.4 5.5~ 5.6 |
| 41. A tree that learns by heart | 12 | Limit a tree, and name its weak spots | analyse or create | GE 5.7 5.9~ 5.10 |
| 42. Steps instead of slopes | 10 | Forecast numbers with a tree and compute its price | apply | GE 5.8 |
| 43. Many guesses, one vote | 11 | Explain why a vote beats its voters, and when it doesn’t | apply | GE 6.1 |
| 44. The same data, shaken | 12 | Explain bagging and use the out-of-bag error | apply | GE 6.2 |
| 45. A forest | 11 | Build a random forest and read its importances with care | apply | GE 6.3 |
| 46. Listen to those who were wrong | 11 | Do one round of AdaBoost by hand | apply | GE 6.4 |
| 47. Fit what’s left over | 12 | Add up small trees by gradient boosting, and stop in time | apply | GE 6.4 |
| 48. Which team for which job? | 10 | Choose an ensemble, or none, for a given job | analyse or create | GE 6.5~ |
| 49. Lonely in many dimensions | 11 | Compute what happens to edges and distances in many dimensions | apply | GE 7.1 7.2 |
| 50. The best shadow | 11 | Find the main directions and compute a point’s new numbers | apply | GE 7.2 7.3 |
| 51. How many numbers are enough? | 11 | Choose the number of dimensions, rebuild, and spot strange examples | apply | GE 7.3 |
| 52. Unroll it, don’t squash it | 11 | Say when to unroll instead of project, and what a random projection does | understand | GE 7.2 7.4~ 7.5~ 7.6~ |
| 53. Groups without names | 12 | Do k-means by hand and start it well | apply | GE 8.1 |
| 54. How many groups? | 10 | Choose the number of groups by elbow and silhouette | apply | GE 8.1 |
| 55. A few labels go a long way | 12 | Spend a few labels where they bring most | analyse or create | GE 8.1 |
| 56. Islands of any shape | 11 | Find islands of any shape with DBSCAN | apply | GE 8.1 |
| 57. Never seen isn’t impossible | 12 | Learn chances by counting, and avoid the deadly zero | apply | FD 6.1~ 6.2~ 6.3 6.4 6.8~ |
| 58. A little of each | 12 | Fit a mixture of bells with EM | apply | GE 8.2 · FD 6.5 |
| 59. How many bells? | 11 | Choose the number of bells by BIC and AIC | apply | GE 8.2 |
| 60. That’s not one of mine | 11 | Flag what doesn’t belong, and set the bar for it | analyse or create | GE 8.2 |
| 61. Learning by trying | 11 | Weigh exploring against harvesting | understand | FD 6.6^ 6.7^ |
| 62. From the first picture to the lagoon | 14 | Carry one detector through all eight steps of a project | analyse or create | GE 2.1~ 2.2~ 2.3~ 2.4~ 2.5~ 2.6~ 2.7~ 2.8~ |

#### Unit 15: Vision for floating debris

From one neuron to a detector that finds trash on the water, with a test plan written before the code. 75 lessons, 1016 minutes.

| Lesson | Min | You can... | Level | Covers |
|---|---|---|---|---|
| 1. A neuron that says yes or no | 12 | Say what a neuron works out, and read its weights | understand | GE 9.1 · BI 1^ |
| 2. The line that moves when it’s wrong | 13 | Correct a neuron by the perceptron rule, and say when that ends | apply | GE 9.1 · BI 2^ 5^ |
| 3. Not with one line | 13 | Explain what a hidden layer adds, with exclusive or | understand | GE 9.1 · BI 6^ |
| 4. Why the bend matters | 13 | Say why there has to be a bend between two layers, and build a curve from hinges | understand | GE 9.1 · BI 6^ |
| 5. A whole layer in one line | 13 | Work out a dense layer as a matrix product and count its weights | apply | GE 9.1 |
| 6. Forward, then who’s to blame? | 14 | Go forward and back through one neuron by hand | apply | GE 9.1 · BI 8^ |
| 7. Backwards through a layer | 14 | Send blame back through a layer, over several paths and through a bend | apply | GE 9.1 · BI 8^ |
| 8. Four ways to get a slope | 13 | Compare four ways to a slope, and use a nudge as a check | apply | GE A · BI 8^ B^ |
| 9. Don’t start all the same | 12 | Say why the start weights have to be random, and compare runs fairly | understand | GE 9.1 · BI 7^ |
| 10. What comes out at the end? | 14 | Choose the end and the cost of a network to fit the question | apply | GE 9.2~ · BI 4^ 5^ |
| 11. How deep, how wide? | 14 | Choose depth, width and learning rate for a first try | analyse or create | GE 9.3 · BI 6^ |
| 12. Boxes of numbers | 14 | Use tensors: shape, type, copy or view, and the graphics card | apply | GE 10.1 · BI A^ |
| 13. The slope for free | 13 | Let PyTorch work out slopes, and keep them clean | apply | GE 10.1 · BI 8^ |
| 14. Five lines that train | 13 | Write the five lines of a training loop | apply | GE 10.2 10.3 |
| 15. Stack the layers | 13 | Stack layers, count their weights, and write a module of your own | apply | GE 10.3 10.6 |
| 16. A handful at a time | 13 | Feed a network in batches with a dataset and a loader | apply | GE 10.4 |
| 17. Is it any good yet? | 13 | Test a network properly while it trains | apply | GE 10.5 |
| 18. Two ways in, two ways out | 14 | Build networks with several inputs, a shortcut or several answers | apply | GE 10.6 |
| 19. From photo to answer | 14 | Build a classifier for photos, and turn its scores into an answer | apply | GE 10.7 |
| 20. Let the search learn | 14 | Let a search program choose the settings, and break off hopeless tries | apply | GE 10.8 · BI 1^ |
| 21. Keep it, and load it safely | 13 | Save a network with everything it needs, load it safely, and speed it up | apply | GE 10.9 10.10~ |
| 22. The signal that dies | 13 | Explain why the signal dies or explodes in deep networks | understand | GE 11.1 · BI 9^ |
| 23. Start with the right size | 13 | Choose start weights by the number of inputs and the bend | apply | GE 11.1 · BI 7^ |
| 24. Neurons that die | 13 | Spot dead neurons, and choose a bend | analyse or create | GE 11.1 |
| 25. Keep every layer level | 15 | Work out batch normalisation by hand, in training and in use | apply | GE 11.1 · BI 7^ |
| 26. A layer of its own, and a leash | 13 | Tell layer from batch normalisation, and clip slopes | apply | GE 11.1 · BI 7^ |
| 27. Roll, don’t walk | 14 | Work out momentum, and say where it helps | apply | GE 11.3 · BI 7^ |
| 28. Every weight its own step | 14 | Work out RMSProp and Adam, and choose an optimizer | apply | GE 11.3 · BI 7^ |
| 29. Fast first, gentle later | 14 | Plan the learning rate over time, and find its top speed | apply | GE 11.4 · BI 7^ |
| 30. Somebody is always missing | 14 | Use dropout and other leashes, and get the scale right | apply | GE 11.5 · BI 9^ |
| 31. Ask a hundred times | 13 | Ask a network many times, and read the spread | apply | GE 11.5 · BI 9^ |
| 32. Read the curve, change one thing | 15 | Read learning curves, and choose the next single change | analyse or create | GE 11.6 · BI 9^ |
| 33. Why not connect everything? | 13 | Say why dense layers fail for photos, and what windows do better | understand | GE 12.1 12.2 · BI 10^ |
| 34. A small window that slides | 14 | Slide a window by hand, and count a layer’s weights | apply | GE 12.2 · BI 10^ |
| 35. Edges, steps and sizes | 14 | Work out sizes from padding, window and stride | apply | GE 12.2 · BI 10^ |
| 36. Many filters, many channels | 14 | Work with stacks of maps, and with windows of one dot | apply | GE 12.2 · BI 10^ |
| 37. Keep only the strongest | 13 | Pool a map by hand, and say what it gains and loses | apply | GE 12.3 12.4 · BI 10^ |
| 38. Build your own CNN | 15 | Build a small CNN, and work out how much it sees | apply | GE 12.5 · BI 10^ |
| 39. Will it fit? | 13 | Work out weights, work and memory of a CNN | apply | GE 12.2 |
| 40. From LeNet to Inception | 13 | Say what LeNet, AlexNet, VGG and GoogLeNet each added | understand | GE 12.5 · BI 1^ |
| 41. The shortcut | 13 | Explain what a shortcut makes easy, and build one | understand | GE 12.5 12.6~ · BI 9^ |
| 42. Cheaper windows | 14 | Compare cheaper kinds of layers, and choose a network for the board | analyse or create | GE 12.5 12.7 |
| 43. More pictures from the same pictures | 13 | Vary photos so that the label stays right | apply | GE 12.5 12.8 · BI 9^ |
| 44. Borrow somebody’s eyes | 15 | Fine-tune a borrowed network on few photos | apply | GE 11.2 12.8 · BI 6^ |
| 45. What is it looking at? | 12 | Find out what a network looks at, and set it a trap | analyse or create | BI 10^ |
| 46. A box around the bottle | 13 | Describe a box by numbers, and price its error fairly | apply | GE 12.9 · BI 10^ |
| 47. How much do two boxes agree? | 13 | Work out IoU and GIoU | apply | GE 12.9 · BI 10^ |
| 48. Slide it once | 13 | Say how one pass can replace a sliding network | understand | GE 12.10 · BI 10^ |
| 49. One bottle, five boxes | 12 | Tidy up overlapping boxes with NMS, and know its limits | apply | GE 12.10 · G11 · BI 10^ |
| 50. A grid that guesses boxes | 14 | Read what a YOLO cell says | apply | GE 12.10 · G11 |
| 51. What’s a good detector? | 14 | Work out average precision by hand, and read mAP with care | apply | GE 12.10 |
| 52. Far away is small | 14 | Work out how far a detector sees, and choose lens and input size | analyse or create | GE 12.10 · G10 |
| 53. From a box to a place on the water | 14 | Turn a box into bearing and distance, with an error | apply | G10 |
| 54. Which detector, and may I? | 13 | Choose a detector by sight, speed and licence | analyse or create | GE 12.10 · G11 |
| 55. Same bottle, next picture | 14 | Follow bottles from photo to photo with a filter and an assignment | apply | GE 12.11 |
| 56. Every dot gets a name | 14 | Say what a mask adds, and how a network draws it | understand | GE 12.12 · BI 10^ |
| 57. Day, dusk, glare | 14 | Find out where a detector fails: light, water, place | analyse or create | G10 G11 |
| 58. Plan your photos | 14 | Plan photos and labels by a table | analyse or create | G10 G11 |
| 59. The exam before the program | 14 | Write the exam before training | analyse or create | G10 G11 |
| 60. Small computer, fast enough | 15 | Fit a network onto a small computer, and work out the reaction time | apply | GE 10.10~ B^ · G11 |
| 61. Copy yesterday first | 13 | Set up a forecast that everything else has to beat | apply | GE 13^ |
| 62. A memory with doors | 14 | Say how a network remembers, and what its doors do | understand | GE 13^ · BI 12^ |
| 63. Every word gets a place | 13 | Explain embeddings and tokens, and compare two places | understand | GE 14^ · BI 12^ |
| 64. Ask, and listen to whoever fits | 14 | Work out attention by hand | apply | GE 14^ · BI 12^ |
| 65. Everybody looks at everybody | 14 | Read a transformer block | understand | GE 15^ · BI 12^ |
| 66. Guess the next word | 14 | Say how language models learn, and why they make things up | understand | GE 15^ · BI 12^ |
| 67. A photo in pieces | 14 | Explain how a transformer sees a photo and finds boxes | understand | GE 16^ 17^ · BI 12^ |
| 68. Type what you’re looking for | 13 | Say how photos and words share one space, and use that for labelling | understand | GE 16^ · BI 12^ |
| 69. Through the narrow door | 13 | Use an autoencoder as an alarm for what’s never been seen | understand | GE 18^ · BI 16^ 19^ |
| 70. A picture out of noise | 14 | Compare VAE, GAN and diffusion | understand | GE 18^ · BI 17^ 19^ 20^ |
| 71. Paid at the end | 14 | Work out returns and Q-learning on a small map | understand | GE 19^ |
| 72. When the table gets too big | 14 | Say how networks learn to act, and why the simulator comes first | understand | GE 19^ |
| 73. News from the neighbours | 13 | Pass messages along a graph by hand, and spot over-smoothing | understand | BI 11^ 13^ |
| 74. Left or right, never the middle | 13 | Predict several answers at once, with a mixture or a flow | understand | BI 3^ 6^ 14^ 15^ 18^ |
| 75. The debris detector, start to finish | 15 | Carry a detector from the photos to a message the boat can steer by | analyse or create | GE 12.10 · G10 G11 · BI C^ |

#### Unit 16: A boat you can trust

Algorithms do not make a system. This unit is architecture, faults, testing and the law. 63 lessons, 813 minutes.

| Lesson | Min | You can... | Level | Covers |
|---|---|---|---|---|
| 1. A yellow boat nobody saw | 13 | Say why a boat was hit although everything on board worked, and split the watch from the machine | analyse or create | G23 |
| 2. Would you see her? | 12 | Work out from how far off a small boat can be seen, and how much time that leaves | apply | G23 |
| 3. Who’s watching? | 12 | Write who watches, who steers, and how the watch is handed over | apply | G8 G22 G23 |
| 4. One program that does everything? | 13 | Split the boat into layers and say what each owns | analyse or create | AM 15.1 15.2 15.3 · IN 3.1 |
| 5. Mission, operation, task, action | 13 | Break a mission into operations, tasks and actions with conditions before and after | apply | IN 3.1 3.2 |
| 6. What each layer promises the next | 13 | Write down what each layer promises and assumes | analyse or create | AM 15.3 |
| 7. The boat’s modes | 13 | Draw a table of modes and find its holes | apply | AM 15.3 15.4 |
| 8. Always, and some day | 13 | Write a rule as “always” or “some day”, and check it on a trace | apply | AM 15.3 |
| 9. The smallest wish wins | 12 | Let the smallest wish win, without windup | apply | AM 15.4 |
| 10. Ready-made pieces | 15 | Say what mid-ranging, disturbance observer, predictor and filter pair are good for | understand | AM 15.4 |
| 11. Wiggle, and find the best | 12 | Find the best speed with small swings | apply | AM 15.4 |
| 12. Two motors that fight | 13 | Spot integrators that fight, and share the load | analyse or create | AM 15.5 |
| 13. Who steers what? | 14 | Work out the relative gain and choose the pairing | apply | AM 15.5 |
| 14. One brain or several? | 13 | Compare one agent with several, and say what situation awareness is | understand | IN 2.1~ 2.2~ 2.3~ 3.2 3.3~ 3.4~ 3.5~ |
| 15. Who asks whom? | 14 | Follow a service from the advert to the answer | understand | IN 4.2~ 4.3~ 4.4^ 5.1 B^ C^ D^ |
| 16. Small programs that talk | 13 | Lay the boat out as nodes and topics | apply | IN 5.1 · G9 |
| 17. Ask, or order a long job | 13 | Choose between topic, service and action, and set parameters | apply | IN 5.1 · G9 |
| 18. The connection that never was | 13 | Set the quality of a connection so that both ends agree | apply | G9 |
| 19. Is anyone still there? | 13 | Notice silence with a deadline and a heartbeat, and start nodes in order | apply | G9 |
| 20. Where is “forward”? | 14 | Keep frames and conventions apart | apply | IN E^ · G9 |
| 21. Record everything | 12 | Plan what’s recorded, and play it back | apply | G8 G9 |
| 22. The boat as nodes | 13 | Draw the whole boat as nodes | analyse or create | IN 5.1 · G9 |
| 23. Fault, error, failure | 13 | Tell fault, error and failure apart | understand | IN 3.2 4.4^ · G8 G22 |
| 24. The dog that has to be fed | 13 | Set a watchdog’s patience | apply | IN 3.2 4.4^ |
| 25. Does it add up? | 14 | Find contradictions between sensors, and weigh delay against false alarms | apply | IN 3.2 4.4^ |
| 26. Two out of three | 13 | Work out what a vote of three brings | apply | G8 G22 |
| 27. When both fail together | 13 | Work out what a common cause does to two of a kind | apply | G22 |
| 28. What has to go wrong together? | 14 | Build a fault tree and read its cut sets | apply | G22 |
| 29. What can go wrong with every command? | 13 | Go through a command with guidewords | analyse or create | G22 |
| 30. How bad, how often, how well caught? | 13 | Judge a risk without made-up numbers | apply | G22 |
| 31. Does this safeguard really count? | 14 | Test a safeguard with five questions | analyse or create | G22 |
| 32. Stop isn’t always safe | 13 | Choose the safe state for each place | analyse or create | G8 G22 |
| 33. Inside, degraded, fallback | 13 | Tell envelope, degraded state, fallback and contingency apart | understand | G8 |
| 34. A simple one that watches the clever one | 13 | Put a simple guard behind a clever program | analyse or create | AM 15.3 · G22 |
| 35. A detector you don’t have to trust | 13 | Drive so that a detector may be wrong | analyse or create | G22 |
| 36. The stop button | 13 | Build a stop that needs nothing | apply | G8 |
| 37. When the radio goes quiet | 13 | Rank the messages for a thin link, and write a ladder for silence | analyse or create | G8 G23 |
| 38. Mend the plan, or make a new one? | 12 | Repair a plan or make a new one | apply | IN 3.2 6.3 |
| 39. Enough for the way home? | 13 | Work out when to turn for home | apply | AM 15.4 |
| 40. The table of bad days | 14 | Give every sensor and actuator failure a safe response | analyse or create | IN 4.4^ 5.4 6.3 |
| 41. A sentence that can fail | 13 | Write a requirement that can fail | apply | IN 1.4~ 4.1 6.1 |
| 42. Down the V and up again | 12 | Fit tests to the floors of the V | understand | AM 15.2 · IN 3.6~ 6.1 6.2 · G8 |
| 43. Use cases and bad days | 12 | Write a use case with its second path | apply | IN 4.1 4.4^ F^ |
| 44. Test a part, a pair, the whole | 13 | Write tests for a part, a pair and the whole | apply | IN 5.2 6.2 |
| 45. Break it on purpose | 13 | Put faults in on purpose, in every phase | analyse or create | IN 5.4 6.3 · G8 |
| 46. How many trips prove it? | 13 | Work out how many trips prove a rate | apply | G8 |
| 47. Simulator, dock, lagoon | 13 | Plan the steps from simulator to open water | apply | IN 1.5^ 1.6^ 5.2 5.3 6.3 6.4 · G8 G9 |
| 48. The first hour on the water | 12 | Plan the first hour on the water | apply | IN 6.4 |
| 49. What really stopped her? | 13 | Find the first link of a chain in a log | analyse or create | G23 |
| 50. Write down what happened | 12 | Write a report that others can learn from | apply | G23 |
| 51. A code for big ships | 12 | Say what the MASS Code covers and what it doesn’t | understand | G8 |
| 52. Write your ConOps | 12 | Write a ConOps for one trip | apply | G8 |
| 53. Whom to ask in Lagos? | 13 | Say what to ask NIWA, the NCC and the people of the bay, and in which order | apply | G18 G21 G24 |
| 54. Keep strangers out | 13 | Protect commands with signatures, and notice a false position | apply | G8 G24 |
| 55. A chatbot at the helm? | 13 | Give a language model a job that it can’t break anything with | analyse or create | G24 |
| 56. The gain that tunes itself | 13 | Say what a self-tuning gain does, and put it on a leash | understand | AM 15.6^ |
| 57. Learn the boat while she sails | 13 | Learn the boat’s numbers on the way, with forgetting | apply | AM 15.6^ |
| 58. Shake it or learn nothing | 12 | Say when a boat learns nothing, and shake her on purpose | analyse or create | AM 15.6^ |
| 59. Look where you know least | 13 | Choose where to look next | understand | FD 1.4^ 8^ |
| 60. Layers of belief | 12 | Pass on belief instead of verdicts | apply | FD 4^ 7^ |
| 61. Two senses, one cause? | 12 | Decide whether two readings have one cause | apply | FD 4^ |
| 62. What nobody can do yet | 12 | Say what’s solid and what’s open | remember | AM 15.7^ · IN 7^ A^ · FD 9^ A^ |
| 63. The boat, start to finish | 14 | Put the whole boat together, and find its weakest place | analyse or create | G8 G22 |

<!-- outline:end -->

## 5. Coverage

[ledger.md](ledger.md) lists all 823 sections: 303 in full, 110 short, 299 as overview, and 111 that are exercises, summaries or reading lists. The script that writes it fails if a section has neither a lesson nor a reason. Chapters 4 to 12 of *Modern Robotics* (robot arms) are listed by chapter, not by section.

Exercises are not copied. They are the starting point for new problems with different numbers and settings, and each problem names the one it came from.

## 6. Figures

[figures.md](figures.md) marks 1,565 numbered figures and tables: 114 essential (redrawn), 512 helpful (look at them in the book), 939 skipped. Labbe's figures have no numbers, so they are planned by chapter. The figures of *Modern Robotics* get listed when unit 2 is built.

## 7. What the app needs

| # | Feature | Why | Design |
|---|---|---|---|
| 1 | Equations | Text supports only bold and lists. This module is full of matrices | `$...$` and `$$...$$` inside existing text, drawn with KaTeX, loaded only when a lesson has equations and kept for offline use |
| 2 | Number answers | "0.83" and "0.833" should both pass | Optional `number: { value, tolerance, unit }` on the typed step |
| 3 | Code | Filters and training loops | Three-backtick blocks in text, scrolling sideways on a phone |
| 4 | Units still to come | Units go live one at a time, and one unit is not the module | `coming` in `module.json` lists the units not written yet. The path shows them as coming soon, and the exam, Module Map and completion stay closed until the list is empty |
| 5 | Modules in pieces | The app was one 1 MB file and the offline cache skips files over 2 MB. I estimate M1 at 1.6 to 1.8 MB, so together they would break offline use | One content file per unit in `content/modules/m1/`, joined on load and fetched separately. `m0.json` stays as it is |
| 6 | Eight diagrams | Below | Same pattern as the six that exist, each with predict and label steps |

| Diagram | What I do with it | First used |
|---|---|---|
| `plot` | Move sliders on a live curve: step response, PID with windup, Bode, aliasing, filter lag, over- and underfitting, precision against recall, righting lever | Unit 1 |
| `block-diagram` | Open and close a loop, trace a signal, label blocks | Unit 1 |
| `vessel-frame` | Turn the boat, add a current, see heading and course separate; drag the lookahead distance | Unit 2 |
| `belief` (new) | Move, sense and watch a belief sharpen, as bars or as particles | Unit 7 |
| `gaussian-update` | Drag a prior and a measurement, watch the product; tilt a covariance ellipse | Unit 7 |
| `encounter` (new) | Place another vessel, see which rule applies and the closest approach | Unit 13 |
| `conv-grid` (new) | Slide a filter over a small image; change stride and padding | Unit 15 |
| `boxes` (new) | Drag boxes to see IoU and what non-max suppression keeps | Unit 15 |

`plot`, `block-diagram`, `gaussian-update` and `vessel-frame` are names the app already reserves.

### Listen: a podcast for each chapter

Every unit gets at least one episode, so the module can also be followed by ear. Two speakers talk through the ideas; numbers and derivations stay in the lessons.

- **Episodes** live in `content/episodes/m1.json`: opening question, chapters, transcript, three takeaways, sources.
- **In the app:** a Listen page, a small player above the tabs, speed, skip, sleep timer, chapters, a transcript that follows along, downloads for offline use, lock-screen controls, and "make a card from this".
- **Before and after:** a question to think about first; one tap for "what stuck?" at the end. Listening is logged apart from study and earns no XP or streak.
- **Sound:** an episode with a recording plays it. Without one, the app reads the transcript aloud with the voices on the phone, which works with no download but stops when the screen locks.
- **Making a recording** (free, on this computer): `npm install kokoro-js@1.2.1` in a folder outside the repo, then `authoring/record.mjs` says every line (`speak`), checks them against what Windows' speech recognition hears (`cut`, `hear.ps1`, `compare`) and joins them (`join`); `authoring/to-mp3.ps1` makes the MP3 for `public/audio/`. Run `sounds` first: it shows words the voices would get wrong. The voices are Kokoro-82M (Apache 2.0) and the app says they are computer-made.
- **Left out:** the private feed for other podcast apps and the paid voice service in the learning plan both need a server, and the app has none.

## 8. Size and hours

| | Estimate |
|---|---|
| Units, lessons | 16 units, 158 lessons, about 33 hours in the app |
| Steps | about 1,400 |
| Cards | about 600, or 9 a day over ten weeks; the app allows 15 |
| Podcast episodes | at least 16, one per unit |
| Problems with full solutions | about 100 |
| Reading chunks | about 110, over about 1,900 pages |
| Capstone projects | 4, from the learning plan: boat filter, Nomoto and heading control, COLREGs avoidance, debris detector |

| Part | Units | Hours |
|---|---|---|
| Signals | 4 | 25 |
| Control | 1, 5, 6, 10 | 60 |
| State estimation | 7, 8, 9 | 90 |
| Probabilistic robotics | 11 | 30 |
| Kinematics and frames | 2 | 15 |
| Machine learning | 14, 15 | 60 |
| Deep learning reference | 15 | 20 |
| Marine GNC | 12 | 50 |
| COLREGs | 13 | 15 |
| The three added books: hull, perception, systems | 3, 16 | 20 |
| **Total** | | **385** |

Over the catalog's ten weeks that is 38.5 hours a week, nearly all of a 40-hour sprint week. If the weeks fill up, the module runs longer; the content stays.

## 9. Build order

One unit per batch: features, lessons, cards, reading guide, problems, podcast episode, checks, commit, push. There is no draft stage: each unit goes live as soon as it is made and passes the checks. `node authoring/coming.mjs m1` then takes it off the coming-soon list.

1. **Batch 1:** features 1 to 5, `plot` and `block-diagram`, unit 1, then Listen with the unit 1 episode. Unit 1 is the sample to judge the rest by.
2. **Batches 2 to 16:** one unit each, in order, with each diagram built in the unit that first uses it.
3. **Last:** module map, exam, capstones, final report.

Units 2, 3, 4 and 14 depend on little else, so any of them can move earlier.

## 10. Free editions

Downloaded to `sources/` on 22 December 2026. That folder never goes to GitHub.

| File | From | Why |
|---|---|---|
| *State Estimation for Robotics*, 2nd ed. | the author's site, asrl.utias.utoronto.ca | Replaces the retired 1st edition; adds inertial navigation |
| *Modern Robotics*, updated 1st ed. preprint | the authors' site, hades.mech.northwestern.edu | The edition the authors keep corrected |
| *Maneuvering and Control of Marine Vehicles* | MIT OpenCourseWare | Main source for unit 12, with Fossen’s slides |
| Labbe, current chapters 7-13 and app. H | the author's GitHub | Process noise, unscented and particle filters, smoothing, least squares |
