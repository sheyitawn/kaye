// The M1 outline as data. build-plan.mjs turns it into ledger.md and figures.md and checks that nothing is missing.
//
// Lesson line:  title | minutes | level | objective | what it covers
// Levels:       R remember, U understand, A apply, C analyse or create
// Coverage:     "AM 1.1 1.2~ 4.3^"  = book, then sections. No mark: taught in full. ~ short. ^ overview only.
//               "AM 12^" covers a whole chapter. G1..G18 are the gap fills listed in plan.md.

export const books = {
  AM: 'Åström & Murray, Feedback Systems',
  LA: 'Labbe, Kalman and Bayesian Filters in Python',
  BF: 'Barfoot, State Estimation for Robotics',
  TH: 'Thrun, Burgard & Fox, Probabilistic Robotics',
  LP: 'Lynch & Park, Modern Robotics',
  GE: 'Géron, Hands-On Machine Learning',
  BI: 'Bishop & Bishop, Deep Learning',
  WI: 'Wilson, Basic Naval Architecture: Ship Stability',
  IN: 'Insaurralde, Intelligent Autonomy for Unmanned Marine Vehicles',
  FD: 'Ferreira & Dias, Probabilistic Approaches for Robotic Perception',
}

export const units = [
  {
    title: 'The autonomy loop',
    why: 'The map for everything after it: what a boat has to sense, estimate, decide and do, and why feedback is the trick.',
    lessons: `
What makes a boat autonomous | 14 | U | Trace one decision of the boat through sense, estimate, decide and act | AM 1.3 1.8~; TH 1.1 1.2 1.3~ 1.4~; IN 1.1 1.2~ 1.3~ 2.1~
Feedback and feedforward | 15 | U | Say what each can and cannot fix, and pick one for a given disturbance | AM 1.1 1.2 1.5
Why feedback works | 15 | A | Compute how loop gain shrinks a disturbance and a modelling error | AM 2.1 2.3 2.5 1.4~
What feedback costs | 14 | U | Explain how delay, noise and high gain turn feedback against you | AM 1.5 2.6
On-off, P, PI and PID | 15 | U | Predict the steady error and the response of each simple controller | AM 1.6 2.3
Follow a target, switch modes | 15 | A | Turn a wanted speed and damping into PI gains, and draw the logic that switches controllers | AM 1.7 2.4`,
  },
  {
    title: 'Frames, pose and motion',
    why: 'Every later unit says where something is relative to something else. Get the frames wrong and nothing else works.',
    lessons: `
Configurations and degrees of freedom | 13 | A | Count the degrees of freedom of a boat, a gripper and a wheeled robot | LP 1~ 2.1 2.2 2.3
What a vehicle cannot do | 12 | U | Tell a position constraint from a velocity constraint, and spot an underactuated vehicle | LP 2.4 2.5
Rotating a frame in the plane | 14 | A | Move a sensor reading from the boat frame to the world frame | LP 3.1; BF 6.1
Rotation matrices in 3-D | 14 | A | Build, check, combine and invert rotation matrices | LP 3.2; BF 6.2
Turn rates and the exponential | 15 | A | Add up a gyro exactly, and say how far apart two attitudes are | LP 3.2 3.3; BF 6.2
Euler angles, gimbal lock and quaternions | 14 | U | Choose a rotation representation and say what it costs | LP B; G3
Homogeneous transforms | 14 | A | Chain transforms from camera to boat to world | LP 3.3; BF 6.3
Twists and wrenches | 13 | U | Describe a motion and a force in one six-number form | LP 3.3 3.4 A~
North-east-down, body, heading and course | 15 | A | Separate heading, course and sideslip when a current is running | G3 G4
From latitude and longitude to metres | 15 | A | Turn a GPS fix into metres north and east of home, and say when a flat Earth stops being good enough | G3
Wheels and odometry | 15 | A | Turn wheel counts into a pose and explain how the error grows | LP 13.1 13.2~ 13.3 13.4 13.5~
Paths for a robot that can’t slide | 15 | A | Plan a path a car or boat can really drive, and steer onto it | LP 13.3
Cameras, range sensors and inertial sensors | 15 | U | Write what each sensor measures as a function of the pose | BF 6.4; FD 2.1~ 2.2 2.3
Arms: reach, speed and force | 15 | R | Say what an arm can reach, how fast and how strongly, and which chapter answers which question | LP 4^ 5^ 6^ 7^ 8^ 9^ 11^ C^ D^
Finding a way, and holding on | 15 | U | Choose a kind of planner and a kind of grasp, and say what each promises | LP 10^ 12^ 13.5~`,
  },
  {
    title: 'Staying upright',
    why: 'Autonomy is no use on a boat that capsizes. This is the smallest amount of naval architecture that keeps the hull honest.',
    lessons: `
Why boats float | 14 | A | Find the draught of a loaded hull from Archimedes | WI 3.1 3.2 3.3 3.4 3.5
A hull in numbers | 13 | A | Compare hulls by their coefficients and Froude number, and run the design loop | WI 1.1^ 1.2^ 1.3^ 1.4~ 1.5 1.6~ 1.7 1.8~
Where the weight acts | 13 | A | Find the centre of gravity of a boat from its parts, and how it moves | WI 2.1 2.2 2.3 2.4 2.5 2.6 2.7 2.8 2.9
The metacentre | 15 | A | Compute GM and the righting moment of a simple hull, and say where BM comes from | WI 5.8 5.9 8.1; G3
Beam, and why two hulls | 14 | A | Predict what beam and hull spacing do to GM | WI 5.6 8.2 8.3~ 8.4 8.5 8.6~
Loading and trim | 15 | A | Find sinkage, trim and GM after loading, and load a boat within limits | WI 5.4 5.5 5.7~ 7.1 7.2 7.3 7.4 7.5~
Loose water, hanging loads and touching bottom | 15 | A | Work out what loose water, a hanging load and the ground take off GM | WI 7.6~ 7.7^ 8.7; G3
Leaning: shifted weight and loll | 14 | A | Predict the lean from a shifted weight, and tell loll from an off-centre load | WI 9.1 9.2 9.3
The righting lever at large angles | 14 | C | Read a GZ curve and say which change helps most | WI 10.1 10.2 10.3~
Gusts, energy and the rules | 15 | A | Find how far a gust throws a boat, and check a curve against the IMO limits | WI 10.4; G3
Measuring a real hull: Simpson’s rule | 14 | A | Find area, volume and BM of a real hull from measurements | WI 4.1 4.2 4.3~ 5.1 5.2 5.3 6.1 6.2 6.3~ 6.4~
The inclining test | 13 | A | Plan an inclining test and find KG from its readings | WI 7.8
Roll period: stability with a stopwatch | 14 | A | Time how a hull rolls and say what a slower roll means for its GM | G3
Flooding | 13 | A | Find how a flooded boat floats, and where foam and walls must go | WI 11.1 11.2 11.3~ 11.4~ 11.5~ 11.6~ 11.7
Launching, and how ships capsize | 14 | U | Name what can go wrong at a launch and in waves, and what the newest rules check | WI 12.1~ 12.2~ 13.1~ 13.2~ 13.3^ 13.4~ 14.1 14.2~ 14.3^; G17`,
  },
  {
    title: 'Signals',
    why: 'Every sensor on the boat is a sampled, noisy signal. Filters fix some of that and charge you in delay.',
    lessons: `
From wave to numbers | 13 | A | Choose a sample rate from the sampling theorem | G1
The wheel that turns backwards | 15 | A | Predict the false frequency when the rate is too low, and stop it at the sensor | G1; AM 8.5~
Noise, and what averaging buys | 14 | A | Work out what averaging buys, and when it buys nothing | G1
Precise is not the same as right | 14 | A | Tell noise from bias and rounding, and pick the cure | G1
Take it apart, put it back | 13 | U | Test a system for linearity and use superposition | G1
Convolution by hand | 14 | A | Convolve two short signals by hand, both ways | G1
Weights with a job | 13 | A | Read what a filter does from its weights | G1
Finding the echo | 13 | A | Find a known shape in noise by correlation | G1
Any wave is a sum of sines | 14 | U | Explain the DFT as matching against sines | G1
What the axes say | 13 | A | Turn FFT output into hertz and sizes | G1
Leakage and windows | 13 | C | Spot leakage and choose a window | G1
Spectra in the real world | 15 | C | Plan a measurement and read a machine from its spectrum | G1
What a filter is for | 13 | U | Decide which response to judge a filter by | G1; AM 9.6~
The moving average | 14 | A | Choose the length of an average and state its price | G1
The sharp knife: windowed sinc | 14 | A | Design a filter that separates two frequencies | G1
One line of code | 15 | A | Design one-line low-pass, high-pass and notch filters | G1
The price is delay | 15 | C | Turn filter delay into lag and choose a filter for a loop | G1; AM 10.4~ 14.1~
Two bad sensors, one good angle | 14 | A | Blend a gyro and an accelerometer, and choose the share | G1 G19`,
  },
  {
    title: 'Models that move',
    why: 'Control and filtering both need a model. This unit builds one, tests whether it is stable and makes it linear.',
    lessons: `
What a state is | 13 | U | Say what has to be in a system's state, and test whether it's enough | AM 3.1
Writing down a boat | 14 | A | Write a boat as a state-space model with A, B, C and D | AM 3.2
Simulate it, step by step | 14 | A | Simulate a model with Euler steps and choose the step length | AM 3.2
Physics into a model | 14 | A | Build a model from balances of mass, momentum and energy | AM 3.1 3.4~ 4.1
Data into a model | 15 | A | Get stiffness, mass, damping and time constant from a push test | AM 3.3
Where a model stops being true | 13 | A | Give the range in size and speed over which a model holds | AM 3.1 3.3
The same maths in other worlds | 14 | R | Recognise the same models in circuits, computers, medicine and populations | AM 4.2~ 4.3^ 4.4^ 4.5^ 4.6^ 4.7^
A map of every motion | 13 | U | Read a phase portrait | AM 5.1 5.2
Where it can rest | 13 | A | Find resting points and limit cycles | AM 5.2 4.7^
Stable, or only balanced | 13 | A | Tell stable, asymptotically stable and unstable apart | AM 5.3
Two numbers that decide | 15 | A | Decide local stability from eigenvalues | AM 5.3
Modes: fast and slow | 13 | A | Split a motion into modes and predict it from its eigenvalues | AM 6.1 6.2
From one tick to the next | 14 | A | Turn a smooth model into an exact one from tick to tick | AM 6.2 6.3
Energy that only falls | 15 | A | Use an energy-like function to prove stability and to design a controller | AM 5.4
How far, and how much | 14 | A | Find a region of attraction and the point where a system tips | AM 5.5
Four numbers from one step | 13 | A | Read rise time, overshoot, settling time and steady state, and foretell them from eigenvalues | AM 6.3 2.2
Shake it and watch | 14 | A | Read gain, lag, peak and bandwidth from a frequency response | AM 6.3 2.2
A straight-line boat | 15 | A | Linearise a nonlinear model about a cruising speed and say where it breaks | AM 6.4`,
  },
  {
    title: 'Frequency and PID',
    why: 'PID runs most of the world, including your heading autopilot. This is how to design it instead of guessing.',
    lessons: `
One number for every signal | 14 | U | Say what a transfer function is, and use it on one signal | AM 9.1 9.2
Read it off the equation | 15 | A | Go between a differential equation and a transfer function | AM 9.2
Algebra instead of calculus | 14 | A | Use the Laplace transform to find a response and where it ends | AM 9.3
Boxes that multiply | 15 | A | Reduce a loop to one transfer function | AM 9.4
Poles and zeros | 15 | A | Read a system from its poles and zeros, and spot what cancelling hides | AM 9.5
Two curves, one system | 14 | A | Read gain and lag off a Bode plot | AM 9.6
Sketch it with a ruler | 15 | A | Sketch a Bode plot from its corners | AM 9.6
Let the boat draw it | 14 | A | Get a model, delay included, from a frequency test | AM 9.6
Where the swinging comes from | 14 | U | Explain how gain and delay together make a loop swing | AM 10.1
Around minus one | 15 | A | Judge a closed loop with the Nyquist curve | AM 10.2
How much can go wrong? | 15 | A | Find the gain, phase, delay and stability margins | AM 10.3
Steep means late | 14 | C | Say why gain can’t fall steeply, and what a wrong-way start costs | AM 10.4
Swinging that feeds itself | 14 | A | Predict the swing of an on-off loop, and say when gains can’t build up | AM 10.5
P, I and D at work | 14 | U | Predict how each term changes the response | AM 11.1
Choose the poles, get the gains | 15 | A | Work out I and PI gains for a first-order boat | AM 11.2
A heading autopilot | 15 | A | Work out PD and PID gains for a boat that turns | AM 11.2
Push it, then tune it | 15 | A | Tune from a push test and check the margins | AM 11.3
Make it swing, then tune it | 14 | C | Tune from a relay test, and choose between the methods | AM 11.3
When the motor is flat out | 14 | A | Explain windup and add anti-windup | AM 11.4
PID for the real world | 15 | A | Filter the D, weigh the target, and switch without a kick | AM 11.4 11.5
PID in twenty lines | 15 | A | Write a PID that runs on a computer | AM 11.5
Four curves to judge a loop | 15 | C | Read the four sensitivities and say what a controller costs | AM 12.1 12.2
Bend the loop into shape | 15 | C | Shape a loop with lead and lag | AM 12.3
Watch the poles move | 14 | A | Read a root locus and choose a gain from it | AM 12.5
A loop inside a loop | 14 | C | Split a hard problem into a fast and a slow loop | AM 12.6
Wrong model, good loop | 14 | C | Say how wrong a model may be | AM 13.1 13.2 13.3~ 13.4^
What no controller can do | 15 | C | Name the limits set by delay, wrong-way starts, falling over and weak motors | AM 14.1 14.2 14.3 14.4~ 14.5~ 14.6`,
  },
  {
    title: 'Belief',
    why: 'A sensor never tells you the truth, only evidence. This unit turns evidence into a belief you can compute, and tells you how far to trust it.',
    lessons: `
Two wrong answers | 14 | A | Blend a prediction with a reading by hand, and say why the blend beats both | LA 1^ 2.1 2.2 2.3 2.4; BF 1^
A filter is a loop | 15 | A | Pick g and h by where they put the poles, and predict lag and jitter | LA 2.5~ 2.6~ 2.7~ 2.8 2.9 2.10 2.11~ 2.12~
Only evidence | 14 | U | Tell a certain conclusion from a likely one, and say what noise really is | TH 2.1~ 2.2; FD 1.1 1.3; BF 1^
Turn the sensor round | 14 | A | Get from what a sensor does to what you should believe | TH 2.2; FD 1.3; BF 2.1
Rare faults, costly mistakes | 14 | A | Decide with a belief and the price of each mistake | FD 1.3 1.2~; TH 2.4
When may you multiply? | 15 | C | Say when two readings count as two, and repair it when they don't | TH 2.2; FD 1.2~ 1.3; BF 2.1
Arrows for "depends on" | 15 | U | Read a Bayesian network: its product, what is linked, what explains what away | FD 1.5 3.1~ 3.2
What belongs in the state | 13 | U | Say what a state must hold, and spot what is missing | TH 2.3
Two laws and a belief | 14 | U | Write a motion law and a sensor law as tables, and name the two beliefs | TH 2.3; FD 3.2
The Bayes filter by hand | 15 | A | Run predict and update on a small state, step by step | TH 2.4; LA 3.1 3.2 3.3 3.4 3.5 3.6
Why the filter is right | 14 | C | Derive the filter from Bayes, total probability and Markov | TH 2.4 2.7^
When the past leaks in | 14 | C | Spot a broken Markov assumption, and repair it | TH 2.4; LA 3.7
A world in boxes | 14 | A | Turn a smooth belief into cells, and choose their size | TH 4.1 2.5; LA 3.8
Found by the depth | 14 | A | Localise a boat with nothing but a depth sounder and a map | TH 4.1; LA 3.6
The grid filter in code | 15 | C | Write predict and update, and test them | LA 3.4 3.5 3.6; TH 4.1
Small boxes, big bill | 13 | U | Estimate the cost of a grid, and cut it down | TH 4.1; LA 3.9
Is anything there? | 14 | A | Add up evidence in log odds with an inverse model | TH 4.1
How sure, in bits | 14 | A | Measure doubt as entropy | FD 1.4; BF 2.1; TH 2.2
Where to look next | 14 | C | Choose the look that is worth most | FD 1.4; BF 2.1
How far apart are two beliefs? | 14 | A | Measure the price of a wrong belief | FD 1.4; BF 2.1
One bell for everything? | 14 | U | Say why robots love the bell, and when it is the wrong shape | LA 5.1 5.2 5.3 5.4~ 5.5 5.6~ 5.7~; BF 2.2; TH 2.5
Multiply bells, add information | 14 | A | Derive the product of bells, and fuse with inverse covariances | LA 6.3; BF 2.2
Move a bell | 14 | A | Push a mean and a covariance through a matrix, and add noise | LA 6.3; BF 2.2
The error ellipse | 14 | A | Draw the ellipse of a covariance, and choose its size | LA 7.1~ 7.2; BF 2.2
Measure one, learn the other | 15 | C | Correct a hidden quantity through its link to a measured one | BF 2.2; LA 7.2
Is this reading believable? | 14 | A | Gate a reading by its Mahalanobis distance | BF 2.2
Round the bend | 14 | A | Push a bell through a curve, and say when the straight line fails | BF 2.2
Make your own noise | 14 | C | Draw correlated samples, and test a formula by simulation | BF 2.1 2.2
The best anyone could do | 14 | C | Bound the error of any estimator, and place beacons by it | BF 2.1 2.2
A belief about a whole line | 14 | U | Read and steer a Gaussian process | BF 2.3 2.4~`,
  },
  {
    title: 'The Kalman filter',
    why: 'The centre of the module. You should be able to derive it on a blank page and code it from nothing.',
    lessons: `
The weight of the catch | 14 | A | Run predict and update by hand, for one number | LA 6.1 6.2
The gain weighs two doubts | 14 | A | Work out the gain, and say what it means | LA 6.2 6.7
Where it settles | 14 | C | Predict the gain a filter ends up with, from Q and R | LA 6.6~ 6.10
Think before you tune | 14 | C | Name the wrong setting from what the filter does | LA 6.10 6.4
Two sensors, and gaps | 14 | A | Fuse sensors with different rates, and plan readings | LA 6.9; G2
Design one from scratch | 15 | C | Choose state, Q and R for a new job, and code it | LA 6.5 6.6~ 6.8 6.11~
Velocity for free | 14 | U | Explain how a filter estimates what nobody measured | LA 7.3 7.4
A state and its matrix | 14 | A | Write F for a constant speed, a constant pull, and two axes | LA 7.7~ 8.1~ 8.2
Push the doubt forward | 14 | A | Predict a covariance with FPFᵀ + Q | LA 8.3; TH 3.1~ 3.2
What the sensor sees | 14 | A | Build H and R, and read S | LA 7.7~ 8.3 9.1
The gain with matrices | 14 | A | Run one full round with matrices by hand | LA 7.5 8.3; TH 3.2
Five lines, many dialects | 13 | R | Write the five equations, in anybody's letters | LA 7.5 7.9~ 8.2 B~; TH 3.2; BF 3.3
Derive it from Bayes | 15 | C | Get the filter from two bells and a product | TH 3.2; BF 3.3
Derive it from the error | 15 | C | Get the gain by making the error smallest | BF 3.3; AM 8.4; G2
Nobody does better? | 14 | C | Say under which conditions the filter is best, and among what | BF 3.3; AM 8.4
The filter is an observer | 14 | A | Work with the settled gain, and find its poles | AM 8.4; BF 3.3; LA 6.7; G2
Where Q comes from | 14 | A | Turn an unknown push into Q | LA 8.4; G2
Noise between the ticks | 14 | A | Choose a Q that survives a new tick length | LA 8.4; G2
What R hides | 14 | A | Get R from a log or a data sheet, and repair coloured noise | G2; LA 9.1
The first minute | 13 | A | Start a filter without a jump | LA 6.10 9.2; G2
How many derivatives? | 14 | C | Match the order of the filter to the motion | G2; LA 9.2
The current nobody measures | 14 | C | Feed in commands, and estimate what is left | G2; LA 8.2; AM 8.4
The filter in NumPy | 15 | C | Code the filter and test it | LA 7.6 7.8 7.9~ 7.14~ 9.3 A~
When the numbers break | 14 | A | Keep P healthy, and update without an inverse | G2; LA 7.14~
Read the ellipse | 14 | A | Read a filter's state of mind from P | LA 7.12 7.13~ 7.11
Is my filter lying? | 15 | C | Judge a filter by its surprises alone | LA 7.10 7.11; G2; AM 8.4
A thousand trips | 14 | C | Judge a filter against a known truth | BF 3.3; G2
Follow the throw | 14 | A | Track a thrown ring, and test the prediction first | LA 9.4 9.5
Bad readings, lost tracks | 14 | C | Gate, count misses, start and end a track | LA 9.5; G2
Look back | 14 | A | Smooth a finished trip, or one a few ticks old | BF 3.2; G2
All at once | 14 | U | See a whole trip as one least-squares problem | LA 4^; BF 3.1 3.2 3.4~
The information form | 15 | U | Say when to carry the inverse of P instead | TH 3.4 3.5~; BF 3.3`,
  },
  {
    title: 'Nonlinear fusion on the boat',
    why: 'Real sensors are nonlinear, biased and sometimes wrong. This unit builds the GPS, compass and gyro filter for your boat.',
    lessons: `
A bend moves the average | 14 | U | Show what a bent rule does to a bell, and by how much a straight-line filter is off | LA 10.1 10.2 12.1; BF 4.1; G2
The top isn’t the middle | 14 | C | Tell the most likely value from the average, and say which one a filter reports | BF 4.1
A ruler at every tick | 14 | A | Run an extended Kalman filter for one number | LA 10.3 12.3; TH 3.3; BF 4.2
The slope of a sensor | 15 | A | Write H for a distance, a bearing and a speed | LA 10.3 12.2; TH 3.3; G2
One fix off a landmark | 14 | A | Run a whole update on a distance and a bearing | LA 12.2; TH 3.3; G2
A boat that turns | 15 | A | Predict a curved motion, with the noise where it really enters | TH 3.3; BF 4.2; G2
The bent filter in NumPy | 15 | C | Write the extended filter, and test its slopes against the bent rule | LA 10.3; G2
When the ruler lies | 14 | C | Say beforehand when the straight line fails, and what helps | TH 3.3; BF 4.2; LA 12.2
Lay the ruler again | 14 | A | Repeat the update until it stands on the top | BF 4.2
Halfway between 359° and 1° | 14 | A | Subtract and average angles without falling off the edge | G2
Three ways to know your heading | 14 | C | Choose heading sensors by how each one fails | G3 G12
Drive a circle, fix the compass | 14 | A | Calibrate a compass from one full turn | G3 G12
A gyro that drifts | 14 | A | Put the gyro’s bias into the state | BF 5.1; G3
Can it be found at all? | 14 | C | Check whether an extra unknown leaves a trace of its own | BF 5.1
What goes into the boat’s filter? | 14 | C | Choose state, inputs and readings for a real boat | LA 12.3; G2 G3 G12
The boat’s filter, running | 15 | C | Run GNSS, compass and gyro together, through gaps and a turn past north | LA 12.3; G2 G3
The antenna isn’t the boat | 14 | A | Correct for the antenna’s place and for late readings | G3; BF 4.2
Ask a few points | 14 | A | Send chosen points through a bend, for one number | LA 11.1 11.2; BF 4.2; G2
Points in every direction | 14 | A | Place and weigh points for a whole covariance | LA 11.1 11.3~; G2
The unscented filter | 15 | A | Run a full round without a single slope | LA 11.3~ 11.4; BF 4.2; G2
Ruler or points? | 14 | C | Compare two filters fairly | BF 4.2; G2; LA 12.2
A swarm of guesses | 14 | A | Run predict and weigh with particles | TH 4.2; BF 4.2; G2
Who gets copied? | 14 | A | Resample, and count how many guesses still matter | TH 4.2; BF 4.2; G2
Why weights are allowed | 14 | U | Explain importance sampling, and get a weight from two curves | TH 4.2; G2
When the swarm goes blind | 14 | C | Spot starvation and false certainty, and cure them | TH 4.2 4.3~; BF 4.2; G2
Which filter for this job? | 14 | C | Defend a choice of filter for a sensor set and a computer | BF 4.2 4.3~; TH 3.3 4.3~
Which buoy was that? | 14 | A | Match readings to landmarks, all together | BF 5.2
Let two decide, the rest vote | 14 | A | Throw out wrong readings with RANSAC | BF 5.3
Don’t believe the loud ones | 14 | A | Weigh a reading down by how far off it is | BF 5.3
Learn the noise on the way | 14 | A | Estimate R from a log, or while driving | BF 5.3~; G2
You can’t add two attitudes | 14 | U | Explain why a filter needs special care with rotations | BF 7.1~ 7.2~; G13
Small turns lie flat | 15 | A | Use the exponential map to shake and average rotations | BF 7.1 7.2; G13
Uncertain turns | 14 | A | Push doubt through a rotation, and join two uncertain ones | BF 7.3
The banana, straightened | 14 | A | Describe the doubt of a pose where it is a plain bell | BF 7.1 7.3
A box that only feels | 14 | U | Predict how fast an inertial sensor alone goes astray | G3 G13
Estimate the error, not the thing | 15 | C | Explain and lay out an error-state filter | BF 7.2 7.3; G3 G13
One cloud onto another | 14 | A | Lay two sets of points on top of each other | BF 8.1^ 8.2^
Pull the loop shut | 14 | U | Spread the error of a closed loop over the whole trip | BF 4.3~ 8.3^
Everything at once, and fast | 14 | U | Say which large problem is which, and why it can be solved at all | BF 4.3~ 4.4^ 9^ 10^ A^`,
  },
  {
    title: 'State feedback and observers',
    why: 'When one PID per output is not enough: use the whole state, estimate what you cannot measure, and make the trade-off explicit.',
    lessons: `
What can you steer? | 14 | A | Say which states a push can reach, and which it can hold | AM 7.1
The kick and its echo | 14 | A | Test with B, AB, A²B whether a model can be steered | AM 7.1
Two loads on one trolley | 14 | C | Explain why a state is out of reach, and what helps | AM 7.1
A chain of integrators | 14 | A | Rewrite a model so its own polynomial stands in the first row | AM 7.1
Feed back everything | 14 | A | Compute the gains of a state feedback for poles you choose | AM 7.2
Arrive exactly | 14 | A | Work out the gain for the wish, also around a working point | AM 7.2
Any poles you like | 14 | A | Place poles for any reachable model, and say when it fails | AM 7.2
What you ask for, you pay for | 14 | A | Turn a rise time and an overshoot into poles, and check the thrust | AM 7.3
The slow pair sets the pace | 14 | C | Place four poles: a quick pair and a slow pair | AM 7.3
An error that adds up | 14 | A | Add an integral to a state feedback and choose its gains | AM 7.4
When may you add an integral? | 13 | U | Say which steady pushes an integral removes, and when it can’t be placed | AM 7.4
Put a price on it | 14 | U | Find the cheapest gain for one number | AM 7.5
Where the best gain comes from | 14 | U | Derive the best gain, and say what it costs | AM 7.5
Fair prices | 14 | C | Choose the prices from the largest values you would accept | AM 7.5
The best gain, tick by tick | 14 | C | Compute the best gain in code, for several motors at once | AM 7.5
What can you know? | 14 | A | Test whether a set of sensors reveals the whole state | AM 8.1
Blind spots | 14 | C | Find what a sensor set cannot see, and the manoeuvre that shows it | AM 8.1
Steering and seeing are mirror images | 13 | U | Turn a steering problem into a seeing problem, and back | AM 8.1 8.2
A copy that listens | 14 | A | Design an observer for poles you choose | AM 8.2
How hard should it listen? | 14 | C | Weigh a quick observer against a noisy one | AM 8.2
Steer by the estimate | 14 | U | Combine an observer with a state feedback, and say why both can be designed alone | AM 8.3
Four kinds of state | 14 | U | Sort the states of a system by what reaches them and what sees them | AM 8.3
What separation doesn’t promise | 14 | C | Say what can go wrong with feedback from an estimate, and test for it | AM 8.3
Kalman picks the gain | 14 | A | Compute an observer gain from the noise | AM 8.4
When does a filter settle? | 14 | U | State exactly when the gain settles, and when the error stays bounded | AM 8.4
The best of both | 14 | C | Join the best gain and the best observer, and judge a second sensor | AM 8.4
Plan first, correct later | 14 | U | Split a controller into a plan and a correction | AM 8.5
Read the thrust off the path | 14 | A | Compute states and orders from a planned path | AM 8.5
Give the push a name | 14 | A | Estimate a steady push or a swell, and cancel it | AM 8.4 8.5
Gains that follow the speed | 14 | A | Schedule gains with speed, and say where that ends | AM 8.5
The controller in code | 14 | C | Write observer and feedback as a loop that runs on time | AM 8.5
See the gust coming | 13 | A | Cancel a push that you can measure | AM 12.4
What you can’t undo | 14 | U | Say when a model can’t be inverted, and what to do instead | AM 12.4
One boat, from start to finish | 15 | C | Design, test and defend a whole controller | AM 7.3 8.3 8.5`,
  },
  {
    title: 'Where am I? Localisation and maps',
    why: 'GPS drops out under bridges and beside tall quays. This unit covers finding the pose from sensors and a map.',
    lessons: `
Three numbers for a place | 14 | U | Say what a motion model is, and why its noise should be too large | TH 5.1~ 5.2
Shake the order, not the place | 14 | A | Sample where a boat may be after a noisy order | TH 5.3
Could it have got there? | 13 | A | Judge a move by the order it would have needed | TH 5.3
Turn, go, turn | 15 | A | Take a piece of log apart and sample with it | TH 5.4; LP 13.4~
Not through the quay | 12 | U | Bring the map into the motion model | TH 5.5
One reading, many worlds | 13 | U | Tell forward from inverse sensor models | TH 6.1 6.2; FD 2.5 2.6~
Four reasons for a distance | 14 | U | Break a range reading into its four causes | TH 6.3
Let the log set the numbers | 13 | A | Fit a sensor model to a log | TH 6.3
A whole sweep at once | 14 | A | Score a sweep without getting too sure | TH 6.3 6.7
A soft map | 13 | A | Score a sweep with a likelihood field | TH 6.4
Lay the small map on the big one | 12 | U | Match a small map to a large one | TH 6.5~
A buoy, a distance, a bearing | 13 | A | Turn a sighting of a landmark into poses | TH 6.6 6.7
Three ways to be lost | 12 | U | Classify a localisation problem | TH 7.1~ 7.2
Three gates | 14 | A | Follow the belief of a Markov localiser by hand | TH 7.3 7.4
Big squares, stuck boat | 13 | A | Choose the size of the squares and count the work | TH 8.1~ 8.2
Buoys with names | 13 | A | Localise with an EKF, landmark by landmark | TH 7.5
Whose light is that? | 13 | A | Match landmarks by surprise, and know when not to | TH 7.6 7.8
Two stories at once | 12 | U | Carry several hypotheses until the readings decide | TH 7.7~
A swarm in the harbour | 13 | A | Run Monte Carlo localisation | TH 8.3
How many guesses? | 12 | A | Choose the number of particles | TH 8.3
Too good a sensor | 11 | U | Explain why a sharp sensor can kill the swarm | TH 8.3
Somebody carried her off | 13 | C | Detect a wrong belief and recover from it | TH 8.3
People on the quay | 12 | A | Leave out readings that somebody stood in the way of | TH 8.4
Which way for which harbour? | 12 | C | Choose and test a localisation method | TH 7.8 8.5
Ten thousand yes-or-no questions | 14 | A | Update a grid map in log odds | TH 9.1 9.2; FD 3.4
What one beam says | 13 | A | Use and learn an inverse sensor model | TH 9.2 9.3~
The door that vanished | 11 | U | Say what is lost when squares are treated one by one | TH 9.4~
Two sensors, two maps | 11 | A | Join maps of sensors that see different things | TH 9.2; FD 2.5
Things that move | 11 | U | Give the squares of a map a speed | FD 3.3~ 3.4
Rooms and roads | 11 | U | Compare grids with maps of places | FD 2.4
Hen and egg | 12 | U | Explain why mapping and localising must be solved together | TH 10.1
One table for everything | 15 | A | Work out EKF SLAM on a line by hand | TH 10.2
An old friend repairs everything | 12 | A | Say what a closed loop does to boat and map | TH 10.2 10.3
Ghosts on the chart | 12 | A | Keep a landmark map free of ghosts and twins | TH 10.3
Springs instead of doubts | 13 | A | Solve a small map as a net of springs | TH 11^
Forgetting costs links | 11 | U | Explain what an online filter loses by forgetting poses | TH 12^
Take turns | 13 | U | Describe EM mapping, step-by-step mapping and closing a ring | TH 13^ 14^
What does a mistake cost? | 13 | A | Turn a belief and a price list into a decision | FD 5.1~ 5.2
A plan for every place | 15 | A | Work out a policy by value iteration | TH 15^; FD 5.3~
Look first, or go? | 14 | A | Work out what a look is worth before taking it | TH 16^
The long way is safer | 14 | C | Plan a way that keeps the doubt small | TH 16^; FD 5.4^ 5.5^`,
  },
  {
    title: 'Guidance, navigation and control at sea',
    why: 'Where control and estimation meet your hull. None of the books here covers this, so it rests on Fossen’s handbook slides and other gap fills.',
    lessons: `
Where to, where am I, what to push? | 13 | U | Split a boat’s job into guidance, navigation and control, and pick the freedoms that matter | G3 G4
The water she takes along | 13 | U | Explain added mass and predict the slower start it causes | G3 G4
What holds her back | 13 | A | Work out a top speed from linear and quadratic drag | G3 G4
A boat in the bathtub | 14 | A | Scale a model test to full size with the Froude number | G3
Broadside, all by herself | 13 | U | Explain the Munk moment and read a three-freedom model | G3 G4
Does she hold her line? | 14 | A | Judge straight-line stability from four coefficients | G3 G4
Two numbers for a turn | 13 | A | Predict a turn from K and T | G3 G4
When two numbers aren’t enough | 13 | U | Say when the second-order model is needed, and scale K and T with speed | G4
First the wrong way | 14 | U | Describe the phases of a turn, the drift angle and the pivot point | G3 G4
How much room does a turn take? | 14 | A | Read a turning circle and plan the room for a turn | G3 G4
One push, two numbers | 14 | C | Fit K and T to a turning test from your logs | G4 G5
Left, right, left | 14 | A | Run a zigzag test and read overshoot, K and T from it | G3 G4
Let go and see | 13 | C | Diagnose an unsteady boat with a pull-out and a spiral test | G3 G4
How quick may the helm be? | 14 | A | Choose heading gains from K, T and the largest rudder order | G4; AM 11.2~
A rudder can’t jump | 13 | A | Predict what angle and rate limits do to a heading loop | G4
Ask only for what she can do | 14 | A | Shape a heading command the boat can follow | G4; AM 12.4~
Tell her in advance | 15 | A | Add feedforward for the turn and for the wind | G4; AM 12.4~
How far off the line? | 13 | A | Compute along-track and cross-track error by a rotation | G4
Aim at a point ahead | 14 | A | Compute the desired course from cross-track error and lookahead | G4
How far ahead should she look? | 14 | C | Choose a lookahead distance that fits the autopilot | G4
When to turn for the next one | 13 | A | Choose a switching distance from speed and turning radius | G4
Round the corner | 14 | A | Find the shortest path with a limited turning radius, and say what it asks of the boat | G4
Pointing isn’t going | 14 | A | Find the heading that holds a course in a current | G4 G15
The gap that stays | 15 | C | Explain the steady offset a current causes and remove it with an integral | G4 G15
Let her learn the drift | 14 | C | Estimate the crab angle on the way, and compare it with the integral | G4
Catch a drifting bottle | 13 | A | Choose a law for meeting a moving target | G4
A propeller in three curves | 15 | A | Compute thrust, torque and efficiency from a propeller’s curves | G3 G4
Behind the hull | 14 | A | Correct for wake and suction, and turn a wished thrust into a motor order | G3 G4
Two motors, two wishes | 14 | A | Turn a surge force and a yaw moment into two thruster commands | G3 G4 G5
More motors than wishes | 14 | A | Share a load among many thrusters with weights | G4
What the wind does | 14 | A | Compute wind forces and moment on a hull | G4
A sea is a sum | 15 | U | Read a wave spectrum and make a sea from it | G4
How often does she meet a wave? | 14 | A | Compute the encounter frequency from speed and direction | G4
Let the waves pass | 15 | C | Say which motion to correct and choose a filter for the rest | G3 G4
Which compass, on which mast? | 14 | C | Choose heading sensors for a budget | G4 G12
When the signal goes | 14 | C | Plan for sensor dropouts and false signals | G4 G12
Through the water, over the ground | 14 | A | Simulate a boat with speeds relative to the water | G4 G5
The whole loop in code | 15 | C | Run guidance, control and allocation on a simulated Otter | G5
One trip, a hundred times | 15 | C | Test a guidance system in simulation before it goes on the water | G5
`,
  },
  {
    title: 'Rules of the road',
    why: 'The boat shares the water with ferries, fishing boats and tankers. These rules decide who moves, and code has to respect them.',
    lessons: `
Whose rules? | 13 | U | Say which rules apply where, and use the rules’ own words | G6 G21
Somebody has to look | 14 | A | Work out how far a camera sees a boat, and what Rule 5 asks for besides | G6
How fast is safe? | 14 | A | Choose a speed from stopping distance, sight and closing speed | G6
The light that only gets brighter | 13 | A | Use the constant-bearing test | G6
How close will she come? | 15 | A | Compute time and distance of the closest approach by hand | G6 G7
Steady, until it’s too late | 13 | A | Say how slowly a bearing changes when she’ll pass close | G6
What if her course is a guess? | 14 | A | Put a doubt on the closest distance and act on it | G6 G20
Early, large, clear | 13 | A | Judge whether a manoeuvre is early, large and clear enough | G6
Turn or slow down? | 14 | C | Choose between course and speed for a given meeting | G6
Out of the big ones’ way | 13 | A | Apply “shall not impede” in a channel | G6
Keep to the right | 13 | A | Follow Rule 9 in a narrow channel | G6
Straight across the lanes | 13 | A | Cross a traffic lane with the right heading | G6
The lagoon has its own rules | 14 | A | Name what Nigeria’s inland rules add and change | G15 G18 G21
Coming up from behind | 13 | A | Tell overtaking from crossing and act on it | G6
Nose to nose | 12 | A | Recognise a head-on meeting and act on it | G6
The one on your right | 13 | A | Decide who gives way when courses cross, and how | G6
Red, green, white | 14 | A | Read a vessel’s course off her lights | G6
Lights that say “I can’t” | 14 | R | Name vessels by their lights and shapes | G6
Which rule is it? | 15 | A | Write a classifier for two-vessel encounters | G6 G7
Stand on, but not forever | 14 | C | Decide when the stand-on vessel may and must act | G6 G7
Eight minutes off Japan | 15 | C | Find the decisions that led to a collision | G20
One short, five short | 13 | R | Give and understand sound signals | G6
Nets, sails and a broken engine | 14 | R | Order vessels by Rule 18 and settle two sails by Rule 12 | G6
When nobody sees anybody | 14 | A | Apply Rule 19 when vessels are not in sight of one another | G6
Velocities that end in a crash | 15 | A | Build a velocity obstacle and use it | G7
When does it matter? | 13 | A | Cut a velocity obstacle off in time | G7
Half of the water is forbidden | 14 | A | Turn the encounter classes into forbidden velocities | G6 G7
When her speed is a guess | 13 | A | Widen a velocity obstacle for what isn’t known | G7
Don’t change your mind every second | 14 | A | Add hysteresis to a rule selector | G7
Pick the best of 4,096 | 15 | C | Search a grid of velocities with hard limits and a price | G7
Two ferries at once | 14 | C | Handle several vessels, and notice when no way is left | G6 G7
She can’t jump to a new speed | 15 | C | Compare whole plans instead of velocities | G7
A hundred meetings | 14 | C | Test an avoidance program over all encounters | G7
What has been tried, and what hasn’t | 14 | C | Name what the research covers and what is open | G7
“Fully COLREGs-compliant” | 14 | C | Judge a claim that a system follows the rules | G6 G7
Who’s the master on an empty boat? | 14 | C | Say what the law asks of an uncrewed boat, and what it doesn’t say | G8 G18 G21
Take the watch | 15 | C | Decide the action in mixed encounters | G6`,
  },
  {
    title: 'Machine learning that holds up',
    why: 'The habits that separate a model that works on your laptop from one that works on the lagoon.',
    lessons: `
Write the rule, or let it be found? | 12 | U | Say when a rule is better learned than written, and name task, measure and experience | GE 1.1 1.2 1.3
With answers, or without? | 13 | U | Match a problem to supervised, unsupervised, self-supervised or reinforcement learning | GE 1.4
A little every day | 13 | A | Choose between learning once and learning on, and set a learning rate | GE 1.4
Ask the neighbours | 13 | A | Forecast with nearest neighbours by hand, and compare them with a fitted model | GE 1.4
What bad pictures do | 13 | C | Name what’s wrong with a set of examples and how to repair it | GE 1.5
Learned by heart | 13 | C | Tell overfitting from underfitting by two numbers and choose the remedy | GE 1.5
Three piles | 13 | A | Split data into three piles without twins | GE 1.6
Good at home, bad on the water | 12 | C | Tell learning by heart from another world with a fourth pile | GE 1.6
What will the number be used for? | 12 | C | Turn a wish into a task, a baseline and a measure | GE 2.1 2.2
How wrong is wrong? | 12 | A | Compute MAE and RMSE and choose between them | GE 2.2
Look, then lock the test set away | 13 | A | Take a first look, then draw a stratified test set | GE 2.3
Does one follow the other? | 12 | A | Read correlations and plots, and combine features | GE 2.4
Holes in the table | 12 | A | Fill holes and turn words into numbers | GE 2.5
Metres against grams | 13 | A | Scale features and bend long tails | GE 2.5
The leak nobody sees | 13 | C | Find leaks and build a pipeline that can’t leak | GE 2.5
Ten exams instead of one | 12 | A | Compare models by cross-validation, with average and spread | GE 2.6
Which knob, how far? | 12 | A | Plan a search over settings: grid, random, halving | GE 2.7
Open the envelope once | 12 | C | Test once and report the result with its interval | GE 2.7
Models grow old | 12 | C | Plan how a model is launched, watched and trained anew | GE 2.8 2.9~
99% right, and useless | 12 | A | Fill in a confusion matrix and unmask accuracy | GE 3.1~ 3.2 3.3
Found, missed, false alarm | 13 | A | Compute precision, recall and F1, and say which one matters | GE 3.3
Where do you put the bar? | 12 | C | Choose a threshold from the cost of each mistake | GE 3.3
The whole curve | 11 | A | Read a ROC curve and say when it flatters | GE 3.3
Does 80% mean 80%? | 11 | A | Check whether a stated chance is honest, and correct it | GE 3.3
Plastic, weed or canoe? | 12 | A | Read a table with many kinds and act on it | GE 3.4 3.5
Two answers at once | 10 | U | Tell multiclass, multilabel and multioutput apart, and choose the average | GE 3.6~ 3.7~
The line that misses least | 12 | A | Fit a line in one step and say what it costs | GE 4.1
Downhill in the fog | 12 | A | Take gradient steps by hand and fix a bad learning rate | GE 4.2
A long, narrow valley | 11 | A | Explain the zigzag and cure it by scaling | GE 4.2
One picture at a time | 12 | A | Choose between all, one and a handful of examples per step | GE 4.2
Curves from straight tools | 11 | A | Fit curves with a straight model and count its columns | GE 4.3
Two curves that tell you | 12 | C | Diagnose bias or variance from learning curves | GE 4.4
A price on big numbers | 12 | A | Use ridge regression and choose its price | GE 4.5
Corners make zeros | 12 | A | Explain why lasso drops features, and when to use it | GE 4.5
Stop in time | 11 | A | Stop training in time, and explain double descent | GE 4.5
A line that says “probably” | 11 | A | Turn a weighted sum into a probability and draw the border | GE 4.6
The price of being sure and wrong | 11 | A | Compute the log loss and its gradient | GE 4.6
Shares that add up to one | 11 | A | Turn scores into shares with softmax, and into a loss | GE 4.6
Twenty questions | 11 | U | Follow a decision tree and say how sure a leaf is | GE 5.1 5.2 5.3
Where to cut? | 12 | A | Compute an impurity and choose a cut as CART does | GE 5.4 5.5~ 5.6
A tree that learns by heart | 12 | C | Limit a tree, and name its weak spots | GE 5.7 5.9~ 5.10
Steps instead of slopes | 10 | A | Forecast numbers with a tree and compute its price | GE 5.8
Many guesses, one vote | 11 | A | Explain why a vote beats its voters, and when it doesn’t | GE 6.1
The same data, shaken | 12 | A | Explain bagging and use the out-of-bag error | GE 6.2
A forest | 11 | A | Build a random forest and read its importances with care | GE 6.3
Listen to those who were wrong | 11 | A | Do one round of AdaBoost by hand | GE 6.4
Fit what’s left over | 12 | A | Add up small trees by gradient boosting, and stop in time | GE 6.4
Which team for which job? | 10 | C | Choose an ensemble, or none, for a given job | GE 6.5~
Lonely in many dimensions | 11 | A | Compute what happens to edges and distances in many dimensions | GE 7.1 7.2
The best shadow | 11 | A | Find the main directions and compute a point’s new numbers | GE 7.2 7.3
How many numbers are enough? | 11 | A | Choose the number of dimensions, rebuild, and spot strange examples | GE 7.3
Unroll it, don’t squash it | 11 | U | Say when to unroll instead of project, and what a random projection does | GE 7.2 7.4~ 7.5~ 7.6~
Groups without names | 12 | A | Do k-means by hand and start it well | GE 8.1
How many groups? | 10 | A | Choose the number of groups by elbow and silhouette | GE 8.1
A few labels go a long way | 12 | C | Spend a few labels where they bring most | GE 8.1
Islands of any shape | 11 | A | Find islands of any shape with DBSCAN | GE 8.1
Never seen isn’t impossible | 12 | A | Learn chances by counting, and avoid the deadly zero | FD 6.1~ 6.2~ 6.3 6.4 6.8~
A little of each | 12 | A | Fit a mixture of bells with EM | GE 8.2; FD 6.5
How many bells? | 11 | A | Choose the number of bells by BIC and AIC | GE 8.2
That’s not one of mine | 11 | C | Flag what doesn’t belong, and set the bar for it | GE 8.2
Learning by trying | 11 | U | Weigh exploring against harvesting | FD 6.6^ 6.7^
From the first picture to the lagoon | 14 | C | Carry one detector through all eight steps of a project | GE 2.1~ 2.2~ 2.3~ 2.4~ 2.5~ 2.6~ 2.7~ 2.8~`,
  },
  {
    title: 'Vision for floating debris',
    why: 'From one neuron to a detector that finds trash on the water, with a test plan written before the code.',
    lessons: `
A neuron that says yes or no | 12 | U | Say what a neuron works out, and read its weights | GE 9.1; BI 1^
The line that moves when it’s wrong | 13 | A | Correct a neuron by the perceptron rule, and say when that ends | GE 9.1; BI 2^ 5^
Not with one line | 13 | U | Explain what a hidden layer adds, with exclusive or | GE 9.1; BI 6^
Why the bend matters | 13 | U | Say why there has to be a bend between two layers, and build a curve from hinges | GE 9.1; BI 6^
A whole layer in one line | 13 | A | Work out a dense layer as a matrix product and count its weights | GE 9.1
Forward, then who’s to blame? | 14 | A | Go forward and back through one neuron by hand | GE 9.1; BI 8^
Backwards through a layer | 14 | A | Send blame back through a layer, over several paths and through a bend | GE 9.1; BI 8^
Four ways to get a slope | 13 | A | Compare four ways to a slope, and use a nudge as a check | GE A; BI 8^ B^
Don’t start all the same | 12 | U | Say why the start weights have to be random, and compare runs fairly | GE 9.1; BI 7^
What comes out at the end? | 14 | A | Choose the end and the cost of a network to fit the question | GE 9.2~; BI 4^ 5^
How deep, how wide? | 14 | C | Choose depth, width and learning rate for a first try | GE 9.3; BI 6^
Boxes of numbers | 14 | A | Use tensors: shape, type, copy or view, and the graphics card | GE 10.1; BI A^
The slope for free | 13 | A | Let PyTorch work out slopes, and keep them clean | GE 10.1; BI 8^
Five lines that train | 13 | A | Write the five lines of a training loop | GE 10.2 10.3
Stack the layers | 13 | A | Stack layers, count their weights, and write a module of your own | GE 10.3 10.6
A handful at a time | 13 | A | Feed a network in batches with a dataset and a loader | GE 10.4
Is it any good yet? | 13 | A | Test a network properly while it trains | GE 10.5
Two ways in, two ways out | 14 | A | Build networks with several inputs, a shortcut or several answers | GE 10.6
From photo to answer | 14 | A | Build a classifier for photos, and turn its scores into an answer | GE 10.7
Let the search learn | 14 | A | Let a search program choose the settings, and break off hopeless tries | GE 10.8; BI 1^
Keep it, and load it safely | 13 | A | Save a network with everything it needs, load it safely, and speed it up | GE 10.9 10.10~
The signal that dies | 13 | U | Explain why the signal dies or explodes in deep networks | GE 11.1; BI 9^
Start with the right size | 13 | A | Choose start weights by the number of inputs and the bend | GE 11.1; BI 7^
Neurons that die | 13 | C | Spot dead neurons, and choose a bend | GE 11.1
Keep every layer level | 15 | A | Work out batch normalisation by hand, in training and in use | GE 11.1; BI 7^
A layer of its own, and a leash | 13 | A | Tell layer from batch normalisation, and clip slopes | GE 11.1; BI 7^
Roll, don’t walk | 14 | A | Work out momentum, and say where it helps | GE 11.3; BI 7^
Every weight its own step | 14 | A | Work out RMSProp and Adam, and choose an optimizer | GE 11.3; BI 7^
Fast first, gentle later | 14 | A | Plan the learning rate over time, and find its top speed | GE 11.4; BI 7^
Somebody is always missing | 14 | A | Use dropout and other leashes, and get the scale right | GE 11.5; BI 9^
Ask a hundred times | 13 | A | Ask a network many times, and read the spread | GE 11.5; BI 9^
Read the curve, change one thing | 15 | C | Read learning curves, and choose the next single change | GE 11.6; BI 9^
Why not connect everything? | 13 | U | Say why dense layers fail for photos, and what windows do better | GE 12.1 12.2; BI 10^
A small window that slides | 14 | A | Slide a window by hand, and count a layer’s weights | GE 12.2; BI 10^
Edges, steps and sizes | 14 | A | Work out sizes from padding, window and stride | GE 12.2; BI 10^
Many filters, many channels | 14 | A | Work with stacks of maps, and with windows of one dot | GE 12.2; BI 10^
Keep only the strongest | 13 | A | Pool a map by hand, and say what it gains and loses | GE 12.3 12.4; BI 10^
Build your own CNN | 15 | A | Build a small CNN, and work out how much it sees | GE 12.5; BI 10^
Will it fit? | 13 | A | Work out weights, work and memory of a CNN | GE 12.2
From LeNet to Inception | 13 | U | Say what LeNet, AlexNet, VGG and GoogLeNet each added | GE 12.5; BI 1^
The shortcut | 13 | U | Explain what a shortcut makes easy, and build one | GE 12.5 12.6~; BI 9^
Cheaper windows | 14 | C | Compare cheaper kinds of layers, and choose a network for the board | GE 12.5 12.7
More pictures from the same pictures | 13 | A | Vary photos so that the label stays right | GE 12.5 12.8; BI 9^
Borrow somebody’s eyes | 15 | A | Fine-tune a borrowed network on few photos | GE 11.2 12.8; BI 6^
What is it looking at? | 12 | C | Find out what a network looks at, and set it a trap | BI 10^
A box around the bottle | 13 | A | Describe a box by numbers, and price its error fairly | GE 12.9; BI 10^
How much do two boxes agree? | 13 | A | Work out IoU and GIoU | GE 12.9; BI 10^
Slide it once | 13 | U | Say how one pass can replace a sliding network | GE 12.10; BI 10^
One bottle, five boxes | 12 | A | Tidy up overlapping boxes with NMS, and know its limits | GE 12.10; G11; BI 10^
A grid that guesses boxes | 14 | A | Read what a YOLO cell says | GE 12.10; G11
What’s a good detector? | 14 | A | Work out average precision by hand, and read mAP with care | GE 12.10
Far away is small | 14 | C | Work out how far a detector sees, and choose lens and input size | GE 12.10; G10
From a box to a place on the water | 14 | A | Turn a box into bearing and distance, with an error | G10
Which detector, and may I? | 13 | C | Choose a detector by sight, speed and licence | GE 12.10; G11
Same bottle, next picture | 14 | A | Follow bottles from photo to photo with a filter and an assignment | GE 12.11
Every dot gets a name | 14 | U | Say what a mask adds, and how a network draws it | GE 12.12; BI 10^
Day, dusk, glare | 14 | C | Find out where a detector fails: light, water, place | G10 G11
Plan your photos | 14 | C | Plan photos and labels by a table | G10 G11
The exam before the program | 14 | C | Write the exam before training | G10 G11
Small computer, fast enough | 15 | A | Fit a network onto a small computer, and work out the reaction time | GE 10.10~ B^; G11
Copy yesterday first | 13 | A | Set up a forecast that everything else has to beat | GE 13^
A memory with doors | 14 | U | Say how a network remembers, and what its doors do | GE 13^; BI 12^
Every word gets a place | 13 | U | Explain embeddings and tokens, and compare two places | GE 14^; BI 12^
Ask, and listen to whoever fits | 14 | A | Work out attention by hand | GE 14^; BI 12^
Everybody looks at everybody | 14 | U | Read a transformer block | GE 15^; BI 12^
Guess the next word | 14 | U | Say how language models learn, and why they make things up | GE 15^; BI 12^
A photo in pieces | 14 | U | Explain how a transformer sees a photo and finds boxes | GE 16^ 17^; BI 12^
Type what you’re looking for | 13 | U | Say how photos and words share one space, and use that for labelling | GE 16^; BI 12^
Through the narrow door | 13 | U | Use an autoencoder as an alarm for what’s never been seen | GE 18^; BI 16^ 19^
A picture out of noise | 14 | U | Compare VAE, GAN and diffusion | GE 18^; BI 17^ 19^ 20^
Paid at the end | 14 | U | Work out returns and Q-learning on a small map | GE 19^
When the table gets too big | 14 | U | Say how networks learn to act, and why the simulator comes first | GE 19^
News from the neighbours | 13 | U | Pass messages along a graph by hand, and spot over-smoothing | BI 11^ 13^
Left or right, never the middle | 13 | U | Predict several answers at once, with a mixture or a flow | BI 3^ 6^ 14^ 15^ 18^
The debris detector, start to finish | 15 | C | Carry a detector from the photos to a message the boat can steer by | GE 12.10; G10 G11; BI C^`,
  },
  {
    title: 'A boat you can trust',
    why: 'Algorithms do not make a system. This unit is architecture, faults, testing and the law.',
    lessons: `
A yellow boat nobody saw | 13 | C | Say why a boat was hit although everything on board worked, and split the watch from the machine | G23
Would you see her? | 12 | A | Work out from how far off a small boat can be seen, and how much time that leaves | G23
Who’s watching? | 12 | A | Write who watches, who steers, and how the watch is handed over | G8 G22 G23
One program that does everything? | 13 | C | Split the boat into layers and say what each owns | AM 15.1 15.2 15.3; IN 3.1
Mission, operation, task, action | 13 | A | Break a mission into operations, tasks and actions with conditions before and after | IN 3.1 3.2
What each layer promises the next | 13 | C | Write down what each layer promises and assumes | AM 15.3
The boat’s modes | 13 | A | Draw a table of modes and find its holes | AM 15.3 15.4
Always, and some day | 13 | A | Write a rule as “always” or “some day”, and check it on a trace | AM 15.3
The smallest wish wins | 12 | A | Let the smallest wish win, without windup | AM 15.4
Ready-made pieces | 15 | U | Say what mid-ranging, disturbance observer, predictor and filter pair are good for | AM 15.4
Wiggle, and find the best | 12 | A | Find the best speed with small swings | AM 15.4
Two motors that fight | 13 | C | Spot integrators that fight, and share the load | AM 15.5
Who steers what? | 14 | A | Work out the relative gain and choose the pairing | AM 15.5
One brain or several? | 13 | U | Compare one agent with several, and say what situation awareness is | IN 2.1~ 2.2~ 2.3~ 3.2 3.3~ 3.4~ 3.5~
Who asks whom? | 14 | U | Follow a service from the advert to the answer | IN 4.2~ 4.3~ 4.4^ 5.1 B^ C^ D^
Small programs that talk | 13 | A | Lay the boat out as nodes and topics | IN 5.1; G9
Ask, or order a long job | 13 | A | Choose between topic, service and action, and set parameters | IN 5.1; G9
The connection that never was | 13 | A | Set the quality of a connection so that both ends agree | G9
Is anyone still there? | 13 | A | Notice silence with a deadline and a heartbeat, and start nodes in order | G9
Where is “forward”? | 14 | A | Keep frames and conventions apart | IN E^; G9
Record everything | 12 | A | Plan what’s recorded, and play it back | G8 G9
The boat as nodes | 13 | C | Draw the whole boat as nodes | IN 5.1; G9
Fault, error, failure | 13 | U | Tell fault, error and failure apart | IN 3.2 4.4^; G8 G22
The dog that has to be fed | 13 | A | Set a watchdog’s patience | IN 3.2 4.4^
Does it add up? | 14 | A | Find contradictions between sensors, and weigh delay against false alarms | IN 3.2 4.4^
Two out of three | 13 | A | Work out what a vote of three brings | G8 G22
When both fail together | 13 | A | Work out what a common cause does to two of a kind | G22
What has to go wrong together? | 14 | A | Build a fault tree and read its cut sets | G22
What can go wrong with every command? | 13 | C | Go through a command with guidewords | G22
How bad, how often, how well caught? | 13 | A | Judge a risk without made-up numbers | G22
Does this safeguard really count? | 14 | C | Test a safeguard with five questions | G22
Stop isn’t always safe | 13 | C | Choose the safe state for each place | G8 G22
Inside, degraded, fallback | 13 | U | Tell envelope, degraded state, fallback and contingency apart | G8
A simple one that watches the clever one | 13 | C | Put a simple guard behind a clever program | AM 15.3; G22
A detector you don’t have to trust | 13 | C | Drive so that a detector may be wrong | G22
The stop button | 13 | A | Build a stop that needs nothing | G8
When the radio goes quiet | 13 | C | Rank the messages for a thin link, and write a ladder for silence | G8 G23
Mend the plan, or make a new one? | 12 | A | Repair a plan or make a new one | IN 3.2 6.3
Enough for the way home? | 13 | A | Work out when to turn for home | AM 15.4
The table of bad days | 14 | C | Give every sensor and actuator failure a safe response | IN 4.4^ 5.4 6.3
A sentence that can fail | 13 | A | Write a requirement that can fail | IN 1.4~ 4.1 6.1
Down the V and up again | 12 | U | Fit tests to the floors of the V | AM 15.2; IN 3.6~ 6.1 6.2; G8
Use cases and bad days | 12 | A | Write a use case with its second path | IN 4.1 4.4^ F^
Test a part, a pair, the whole | 13 | A | Write tests for a part, a pair and the whole | IN 5.2 6.2
Break it on purpose | 13 | C | Put faults in on purpose, in every phase | IN 5.4 6.3; G8
How many trips prove it? | 13 | A | Work out how many trips prove a rate | G8
Simulator, dock, lagoon | 13 | A | Plan the steps from simulator to open water | IN 1.5^ 1.6^ 5.2 5.3 6.3 6.4; G8 G9
The first hour on the water | 12 | A | Plan the first hour on the water | IN 6.4
What really stopped her? | 13 | C | Find the first link of a chain in a log | G23
Write down what happened | 12 | A | Write a report that others can learn from | G23
A code for big ships | 12 | U | Say what the MASS Code covers and what it doesn’t | G8
Write your ConOps | 12 | A | Write a ConOps for one trip | G8
Whom to ask in Lagos? | 13 | A | Say what to ask NIWA, the NCC and the people of the bay, and in which order | G18 G21 G24
Keep strangers out | 13 | A | Protect commands with signatures, and notice a false position | G8 G24
A chatbot at the helm? | 13 | C | Give a language model a job that it can’t break anything with | G24
The gain that tunes itself | 13 | U | Say what a self-tuning gain does, and put it on a leash | AM 15.6^
Learn the boat while she sails | 13 | A | Learn the boat’s numbers on the way, with forgetting | AM 15.6^
Shake it or learn nothing | 12 | C | Say when a boat learns nothing, and shake her on purpose | AM 15.6^
Look where you know least | 13 | U | Choose where to look next | FD 1.4^ 8^
Layers of belief | 12 | A | Pass on belief instead of verdicts | FD 4^ 7^
Two senses, one cause? | 12 | A | Decide whether two readings have one cause | FD 4^
What nobody can do yet | 12 | R | Say what’s solid and what’s open | AM 15.7^; IN 7^ A^; FD 9^ A^
The boat, start to finish | 14 | C | Put the whole boat together, and find its weakest place | G8 G22`,
  },
]
