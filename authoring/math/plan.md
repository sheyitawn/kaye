# Maths On-Ramp: build plan

Files beside this one: [ledger.md](ledger.md) (every book section and where it is taught), [progress.md](progress.md) (where the work stands), [report.md](report.md) (what was checked, unit by unit). The lesson recipe, the mastery bar and the checks are those of [Autonomy & Robotics](../m1/plan.md); this page only says what is different.

**Content comes before time.** Nothing is shortened to save hours: a topic that needs more room gets another lesson.

## 1. Brief

- **Module:** `math`, Maths On-Ramp, kind foundation, before Autonomy & Robotics in the catalog.
- **Mastery means:** from a blank page I can say what a matrix does to the plane, solve and project, find eigenvectors and draw the ellipse of a covariance matrix; turn a word problem about chance into conditional probabilities and get it right; and derive the product of two bell curves, which is the update step of a Kalman filter.
- **Budget:** 90 hours: about 30 of lessons, 30 of reading, 20 of problems, 10 of reviews, exam and project. The learning plan had set 35 hours, for the parts of the books that robotics leans on most. This is the full version.
- **Examples come from:** the autonomous boat on the Lagos lagoon, the trash-collecting robot, and Revu where a table device fits better.
- **Project:** derive the product of two one-dimensional Gaussians by hand, then the ellipse of a 2×2 covariance matrix from its eigenvectors, and check both in NumPy (unit 11, lesson 10).

### Books

| Book | Edition | Read | Used for |
|---|---|---|---|
| Strang, *Introduction to Linear Algebra* | 4th ed., 2009 | S | Units 1 to 4, parts of 9 |
| Blitzstein & Hwang, *Introduction to Probability* | 2nd ed., 2019 | S | Units 5 to 10 |
| Labbe, *Kalman and Bayesian Filters in Python* | Current edition, chapters 1 to 5 in full | F | Units 8, 9, 11 |
| 3Blue1Brown, *Essence of Linear Algebra* | Videos with written versions | F | Units 1 to 4 |

The learning plan named the sixth edition of Strang. The copy supplied is the fourth, and pages are cited from it. The order of topics is the same, except that the singular value decomposition comes earlier in the sixth.

## 2. What is different from Autonomy & Robotics

- **Notebook pages are M-1, M-2 and so on**, so they never collide with the robotics pages, whichever module is studied first.
- **It stands on its own.** Lessons look back only to earlier maths units and to Learning How to Learn. Boat examples explain themselves.
- **Every idea is drawn before it is written as a formula**, and most drawings can be dragged: `arrows` (sum, combination, dot product, length, area), `grid` (what a matrix does to the plane), and more with each unit.
- **Robotics builds on it.** Autonomy & Robotics units 7 to 9 (belief, Kalman filters) take the same Labbe chapters further, and refer back here.

## 3. Units

<!-- outline:start -->

#### Unit 1: Vectors and machines

A boat’s position, a force, a photo: all are lists of numbers. A matrix is a machine that turns one list into another. 12 lessons, 155 minutes.

| Lesson | Min | Objective | Level | Sources |
|---|---|---|---|---|
| 1. Arrows and lists | 12 | Read a vector as an arrow and as a list, and add and scale it both ways | understand | ST 1.1; EL 1 |
| 2. Mixing two arrows | 13 | Reach a target as a combination of vectors, and say what a set of vectors can reach | apply | ST 1.1; EL 2 |
| 3. How long, how far | 12 | Work out lengths, distances and unit vectors | apply | ST 1.2 |
| 4. One number for "how much along" | 13 | Use the dot product to test right angles and to measure work and speed along a line | apply | ST 1.2; EL 9 |
| 5. Angles between anything | 13 | Find the angle between two vectors in any number of dimensions | apply | ST 1.2 |
| 6. A matrix is a machine | 13 | Work out a matrix times a vector by columns and by rows | understand | ST 1.3; EL 3 |
| 7. Moving the whole plane | 14 | Read what a 2×2 matrix does from where it puts the two unit arrows, and write one for a wanted move | apply | ST 7.1 7.2~; EL 3 8^ |
| 8. One machine after another | 14 | Multiply matrices and explain why the order matters | apply | ST 2.4; EL 4 5^ |
| 9. Four ways to multiply | 13 | Choose the view of a matrix product that makes a problem easy, and use the transpose | apply | ST 2.4 2.7~ |
| 10. How much it stretches: the determinant | 13 | Read the determinant as an area with a sign | apply | ST 5.1~ 5.3~; EL 6 |
| 11. Three dimensions and the cross product | 13 | Use the cross product for torque, normals and areas | apply | ST 5.3; EL 5 10 11^ |
| 12. Shifting with one more number | 12 | Write moves and turns as one matrix with an extra row | apply | ST 8.7; EL 8 |

#### Unit 2: Solving for the unknown

Four motors must add up to one force. Which thrusts do it? Sometimes one answer, sometimes none, sometimes endlessly many. 13 lessons, 171 minutes.

| Lesson | Min | Objective | Level | Sources |
|---|---|---|---|---|
| 1. Two pictures of the same equations | 13 | See a system of equations as crossing lines and as a mix of columns | understand | ST 2.1 |
| 2. Clearing the unknowns, one by one | 14 | Solve three equations by elimination and back substitution | apply | ST 2.2 |
| 3. When it breaks | 12 | Tell a swap from a real breakdown, and none from endlessly many | apply | ST 2.2; EL 7~ |
| 4. Elimination, written down | 14 | Factor a matrix into L and U and solve again and again cheaply | apply | ST 2.3 2.6 2.7~ |
| 5. Undoing a matrix | 13 | Find an inverse, and say when there is none and when not to compute it | apply | ST 2.5; EL 7 |
| 6. What a matrix can reach | 13 | Test whether a target lies in the column space | understand | ST 3.1; EL 7 |
| 7. What a matrix throws away | 14 | Find the null space and the rank from the reduced form | apply | ST 3.2 3.3; EL 7 |
| 8. All the answers | 13 | Write the complete solution of Ax = b | apply | ST 3.4 |
| 9. Just enough vectors | 13 | Test independence and find a basis and its dimension | apply | ST 3.5 |
| 10. Four spaces, one picture | 13 | Place the four subspaces and their dimensions for any matrix | understand | ST 3.6 |
| 11. Determinants by hand | 13 | Work out a determinant by pivots and by cofactors, and use it for volumes | apply | ST 5.1 5.2 5.3; EL 12~ |
| 12. Pipes, wires and trusses | 13 | Set up the matrix of a network and read its balance laws | understand | ST 8.1~ 8.2 |
| 13. When the numbers wobble | 13 | Use the condition number to say how far a solution can be trusted | apply | ST 9.1 9.2 9.3^ |

#### Unit 3: The nearest answer

Real measurements never agree. The best compromise is a shadow: the point of what you can reach that lies nearest to what you saw. 10 lessons, 131 minutes.

| Lesson | Min | Objective | Level | Sources |
|---|---|---|---|---|
| 1. Spaces at right angles | 12 | Say which subspaces are perpendicular and why | understand | ST 4.1 |
| 2. A shadow on a line | 13 | Project a vector onto a line and find the error | apply | ST 4.2 |
| 3. A shadow on a plane | 14 | Derive the normal equations and the projection matrix | apply | ST 4.2 |
| 4. More measurements than unknowns | 14 | Find the least squares answer of an overfull system | apply | ST 4.3; LA 4^ |
| 5. Fitting your boat’s drag | 14 | Fit lines and curves to a log and read the errors | apply | ST 4.3 |
| 6. Trust some more than others | 13 | Weight measurements by how good they are | apply | ST 8.6 |
| 7. Unit arrows at right angles | 13 | Use orthonormal columns, and recognise rotations and reflections | apply | ST 4.4 |
| 8. Making right angles: Gram-Schmidt | 13 | Turn a basis into an orthonormal one and factor A = QR | apply | ST 4.4 |
| 9. Someone else’s axes | 13 | Change a vector and a matrix from one basis to another | apply | ST 7.2 7.3~; EL 13 |
| 10. Waves as arrows | 12 | Read Fourier coefficients as shadows; see what linear programming adds | understand | ST 8.5 8.4^; EL 16^ |

#### Unit 4: Directions that stay

Every matrix turns most arrows. The few it only stretches tell you how it behaves in the long run. 14 lessons, 189 minutes.

| Lesson | Min | Objective | Level | Sources |
|---|---|---|---|---|
| 1. Arrows that keep their line | 12 | Recognise an eigenvector and its eigenvalue | understand | ST 6.1; EL 14 |
| 2. Finding them | 14 | Work out eigenvalues and eigenvectors of a 2×2 matrix, with trace and determinant as a check | apply | ST 6.1; EL 14 15~ |
| 3. Numbers that turn | 14 | Calculate with complex numbers as lengths and angles | apply | ST 10.1 |
| 4. When nothing keeps its line | 12 | Read a complex pair of eigenvalues as a turn and a stretch | understand | ST 6.1 10.1 |
| 5. The hundredth step | 14 | Diagonalise a matrix and use it for powers | apply | ST 6.2 |
| 6. Where the crowd ends up | 13 | Find the steady state of a Markov matrix | apply | ST 8.3 |
| 7. Change without steps | 14 | Solve a linear differential equation with eigenvectors | apply | ST 6.3 |
| 8. Symmetric matrices | 13 | State and use what is special about symmetric matrices | understand | ST 6.4 |
| 9. Bowls, saddles and energy | 14 | Test whether a matrix is positive definite in four ways | apply | ST 6.5 |
| 10. An ellipse from a matrix | 13 | Draw the ellipse of a symmetric matrix from its eigenvectors | apply | ST 6.5 |
| 11. Every matrix is turn, stretch, turn | 14 | Find and read a singular value decomposition | apply | ST 6.7 |
| 12. What matters most | 14 | Use singular values to compress data and to solve what can’t be solved | apply | ST 6.7 7.3 |
| 13. Same machine, other clothes | 14 | Say what similar matrices share, and how computers find eigenvalues with them | understand | ST 6.6 9.3~ |
| 14. The fast Fourier transform | 14 | Say what Hermitian and unitary matrices are, and why the FFT is fast | understand | ST 10.2 10.3 |

#### Unit 5: Slopes, sums and areas

Speed is a slope. Distance is an area. With those two ideas and a few sums you can read every equation that follows. 12 lessons, 165 minutes.

| Lesson | Min | Objective | Level | Sources |
|---|---|---|---|---|
| 1. Sets and functions | 13 | Read set notation and functions, and undo a function | understand | BH A.1 A.2 |
| 2. Slopes | 14 | Work out a slope from its meaning and read it as a rate | apply | BH A.2~ |
| 3. Rules for slopes | 14 | Differentiate products and chains | apply | BH A.2~ |
| 4. Highest, lowest, and bent | 13 | Find a highest or lowest point and say which way a curve bends | apply | BH A.2~ A.9~ |
| 5. Growth and logarithms | 14 | Use e and the logarithm to turn products into sums | apply | BH A.2 A.8~ |
| 6. Adding many things | 14 | Work with sums, geometric series and factorials | apply | BH A.8 A.2~ |
| 7. A curve seen from close by | 13 | Approximate a function by its Taylor polynomial | apply | BH A.8 |
| 8. Areas | 14 | Work out an integral as an area and as the undoing of a slope | apply | BH A.7~ |
| 9. Tricks for areas | 14 | Substitute, integrate by parts, use symmetry and recognise a known area | apply | BH A.7~ A.9 A.2~ |
| 10. Slopes in many directions | 14 | Find partial derivatives, the gradient, the Jacobian and the Hessian | apply | BH A.6 8.1~ |
| 11. Areas over a plane | 14 | Set up a double integral, and change its variables | apply | BH A.7 A.3~ |
| 12. Step by step, or smoothly | 14 | Solve a simple difference and a simple differential equation, and check an answer | apply | BH A.4 A.5 A.10 |

#### Unit 6: Counting and belief

How sure should you be, before and after you have looked? Probability is the arithmetic of that. 16 lessons, 221 minutes.

| Lesson | Min | Objective | Level | Sources |
|---|---|---|---|---|
| 1. Pebbles | 13 | Describe an experiment by its outcomes and events | understand | BH 1.1 1.2 |
| 2. Equally likely? | 13 | Use the naive definition, and say when it fails | apply | BH 1.3 |
| 3. How to count | 14 | Count with the multiplication rule, with and without repeats | apply | BH 1.4 |
| 4. Choosing k from n | 14 | Count choices in which the order doesn’t matter | apply | BH 1.4 |
| 5. One pile, counted twice | 13 | Prove an identity with a story, and count with walls and dots | apply | BH 1.4 1.5 |
| 6. Same birthday | 14 | Work out the chance of a coincidence | apply | BH 1.4 1.8~ |
| 7. The rules of the game | 15 | Derive results from the axioms, with inclusion-exclusion | apply | BH 1.6 1.7~ |
| 8. After you have looked | 14 | Work out a conditional probability | apply | BH 2.1 2.2 |
| 9. Bayes’ rule | 14 | Turn a conditional probability round | apply | BH 2.3 |
| 10. Split it into cases | 14 | Use the law of total probability | apply | BH 2.3 |
| 11. The alarm that cries wolf | 14 | Judge a detector by its base rate, with odds | create or judge | BH 2.3 |
| 12. Two readings, one belief | 14 | Update again and again, in any order | apply | BH 2.4 2.6 |
| 13. Independent, or not | 14 | Tell independence from conditional independence | apply | BH 2.5 |
| 14. Condition on what you wish you knew | 14 | Solve a problem by splitting on what you’d like to know | apply | BH 2.7 2.10~ |
| 15. One step, then the same again | 13 | Set up and solve an equation from the first step | apply | BH 2.7 |
| 16. Traps | 14 | Spot the prosecutor’s fallacy and Simpson’s paradox | create or judge | BH 2.8 2.9~ |

#### Unit 7: Numbers from chance

Turn outcomes into numbers, and you can ask what to expect and how far off you will be. 17 lessons, 240 minutes.

| Lesson | Min | Objective | Level | Sources |
|---|---|---|---|---|
| 1. A number that isn’t decided yet | 13 | Say what a random variable is and what its distribution is | understand | BH 3.1 3.2 |
| 2. Yes or no, n times | 14 | Use the binomial distribution | apply | BH 3.3 |
| 3. Drawing without putting back | 15 | Use the hypergeometric and the uniform distribution | apply | BH 3.4 3.5 |
| 4. When it hardly matters | 13 | Choose between binomial and hypergeometric, and test two groups against luck | apply | BH 3.9 |
| 5. How much lies below | 14 | Use a cumulative distribution function | apply | BH 3.6 |
| 6. Functions of a random number | 14 | Find the distribution of a function of a random variable | apply | BH 3.7 |
| 7. Independent numbers | 14 | Tell "same distribution" from "same number", and use i.i.d. | understand | BH 3.8 3.10~ |
| 8. What to expect | 15 | Work out an expectation and use its linearity | apply | BH 4.1 4.2 |
| 9. How long until it works | 15 | Use the geometric and negative binomial distributions | apply | BH 4.3 |
| 10. The full set, and a game without end | 14 | Cut a wait into stages, and say when the average may not be put inside | apply | BH 4.3 |
| 11. Count with ones and zeros | 14 | Solve hard expectations with indicators | apply | BH 4.4 |
| 12. Adding up the tails | 15 | Work out an average from its tails, and prove that something exists | apply | BH 4.4 4.9^ |
| 13. How far off | 14 | Work out the expectation of a function, a variance and a standard deviation | apply | BH 4.5 4.6 |
| 14. Rules for spread | 15 | Shift, stretch and add variances, and say when they don’t add | apply | BH 4.6 |
| 15. Rare things, many chances | 14 | Use the Poisson distribution, and say when it fits | apply | BH 4.7 |
| 16. Rare things add up, and split | 13 | Add Poissons, split them, and move between the three counting distributions | apply | BH 4.7 4.8 |
| 17. Let the computer roll | 14 | Check an answer by simulation in Python | apply | BH 3.11~ 4.10~ 4.11~ |

#### Unit 8: The bell curve and its neighbours

Position, time and voltage can take any value. Then chance is an area, and one shape turns up more than any other. 20 lessons, 273 minutes.

| Lesson | Min | Objective | Level | Sources |
|---|---|---|---|---|
| 1. Chance as an area | 13 | Work with a density | apply | BH 5.1; LA 5.1^ |
| 2. Slope and area | 14 | Move between a density and its running total | apply | BH 5.1 |
| 3. What to expect from a curve | 14 | Work out averages from a density | apply | BH 5.1 5.3 |
| 4. Anywhere, equally | 13 | Use the uniform distribution, shift it and scale it | apply | BH 5.2 |
| 5. Every distribution from one | 14 | Make any distribution from a uniform one | apply | BH 5.3 |
| 6. The bell curve | 14 | Say what each part of the normal density does | understand | BH 5.4; LA 5.2 |
| 7. Shift it, stretch it | 13 | Use the normal distribution by standardising | apply | BH 5.4; LA 5.3 5.4~ |
| 8. One, two, three sigma | 15 | Turn a spread into a chance and back, by hand and in Python | apply | BH 5.4; LA 5.6 5.7~ |
| 9. Waiting, with no memory | 14 | Use the exponential distribution | apply | BH 5.5 |
| 10. Events in time | 14 | Move between counts and waiting times in a Poisson process | apply | BH 5.6 13.1 |
| 11. Why you always get the long gap | 13 | Tell an average over gaps from an average over people | apply | BH 5.5 |
| 12. The first and the last | 13 | Work out when the first and the last of several parts fail | apply | BH 5.6 |
| 13. Who comes first | 12 | Use symmetry instead of an integral | apply | BH 5.7 5.8~ |
| 14. Mean, median, mode | 13 | Choose the centre that fits the question | apply | BH 6.1 |
| 15. Lopsided and heavy | 14 | Read skewness and kurtosis, and say when the bell is the wrong shape | apply | BH 6.2 |
| 16. Not every curve is a bell | 14 | Choose between log-normal, Weibull and folded normal | apply | BH 5.4 6.5 |
| 17. From a sample to the truth | 14 | Estimate moments from data, and explain the n − 1 | apply | BH 6.3 5.9~ 6.9~ |
| 18. The most likely bell | 14 | Find the most likely parameters, and say why that is least squares | apply | BH 5.4; ST 4.3 |
| 19. A fingerprint of a distribution | 14 | Use moment generating functions | apply | BH 6.4 6.5 |
| 20. Adding independent numbers | 14 | Show why normals add up to a normal, and Poissons to a Poisson | apply | BH 6.6 6.7 6.8~; LA 5.5 |

#### Unit 9: Several at once

Position and speed are never wrong independently. Knowing how two errors hang together is what lets one sensor correct another. 25 lessons, 341 minutes.

| Lesson | Min | Objective | Level | Sources |
|---|---|---|---|---|
| 1. Two numbers at a time | 14 | Move between joint, marginal and conditional tables | apply | BH 7.1 |
| 2. Chance over a plane | 14 | Find chances and margins from a density over a plane | apply | BH 7.1 |
| 3. Cut, and make the area 1 | 14 | Condition a density on a measured value | apply | BH 7.1 |
| 4. Bayes for things you measure | 15 | Update a belief with a measurement | apply | BH 7.1 |
| 5. How far apart, on average | 13 | Work out expectations of two variables | apply | BH 7.2 |
| 6. Moving together | 14 | Work out covariance | apply | BH 7.3 |
| 7. A number without units | 14 | Work out correlation and the spread of linked sums | apply | BH 7.3 |
| 8. What correlation doesn’t see | 13 | Say what a correlation does and does not tell you | create or judge | BH 7.3 |
| 9. Several kinds of outcome | 13 | Use the multinomial distribution | apply | BH 7.4 |
| 10. The covariance matrix | 14 | Push a covariance through a matrix | apply | ST 8.6; LA 7.2 |
| 11. Weights for linked errors | 13 | Combine readings whose errors are linked | apply | ST 8.6 |
| 12. The bell in two dimensions | 14 | Use the multivariate normal and its margins | apply | BH 7.5 7.6~ 7.7~; LA 7.1^ 7.2 |
| 13. One number corrects the other | 14 | Condition a normal cloud on a reading | apply | BH 7.5 9.5; LA 7.2 |
| 14. The error ellipse | 14 | Draw the ellipse of a covariance matrix, and count how often the truth lies inside | apply | LA 7.2; ST 6.5~ |
| 15. Stretching a density | 13 | Change one variable | apply | BH 8.1 |
| 16. Stretching a patch | 14 | Change several variables with a Jacobian | apply | BH 8.1 |
| 17. Adding is smearing | 13 | Find the density of a sum by convolution | apply | BH 8.2 |
| 18. A belief about a chance | 14 | Learn a success rate with the Beta distribution | apply | BH 8.3 |
| 19. Waiting for the nth | 14 | Use the Gamma distribution and its link with the Beta | apply | BH 8.4 8.5 |
| 20. A belief about a rate | 13 | Learn a rate, and forecast a count | apply | BH 8.4 9.6 |
| 21. First, middle, last | 13 | Find the distribution of the smallest, the middle and the largest | apply | BH 8.6 8.7~ 8.8~ |
| 22. The average, given what you know | 14 | Work out averages given an event | apply | BH 9.1 |
| 23. An average that’s still random | 13 | Use conditional expectation as a random variable | apply | BH 9.2 9.3 |
| 24. Two kinds of spread | 13 | Split a variance by cases | apply | BH 9.5 9.6 9.7~ 9.8~ |
| 25. The best guess is a shadow | 14 | See the conditional expectation as a projection | understand | BH 9.4 9.3~; ST 4.2~ |

#### Unit 10: In the long run

One toss says nothing. A million say a great deal. Here is how much, and what happens when each step depends on the last. 25 lessons, 345 minutes.

| Lesson | Min | Objective | Level | Sources |
|---|---|---|---|---|
| 1. A bent rule and an average | 14 | Say on which side of the truth the rule of an average lies | apply | BH 10.1 |
| 2. How surprised should you be? | 14 | Measure surprise in bits, and what a wrong belief costs | apply | BH 10.1 |
| 3. Limits without details | 14 | Bound a chance from an average and a spread | apply | BH 10.1 |
| 4. Limits that bite | 13 | Tighten a bound with Chernoff, and bound the chance of none | apply | BH 10.1 |
| 5. Averages settle down | 13 | State the law of large numbers, and find how many readings are enough | apply | BH 10.2 |
| 6. The coin pays nothing back | 13 | Tell what evens out in the long run from what doesn’t | understand | BH 10.2 10.3 |
| 7. Areas from rain | 13 | Estimate an area or an average with random numbers, and its error | apply | BH 10.2 10.6 |
| 8. Why the bell is everywhere | 14 | Explain the central limit theorem, and when it needs patience | apply | BH 10.3 |
| 9. A hundred things at once | 14 | Estimate a sum with the bell | apply | BH 10.3 |
| 10. Rich on average, broke in fact | 14 | Tell the average growth from the typical one, and choose a stake | apply | BH 10.3 |
| 11. Squared errors | 14 | Use the chi-square distribution to check errors | apply | BH 10.4 |
| 12. Judging by a few readings | 14 | Give a range for an average with Student’s t | apply | BH 10.4 10.5~ |
| 13. One step remembers one step | 14 | Model a system as a Markov chain | apply | BH 11.1 |
| 14. Many steps at once | 13 | Work out where a chain is after several steps | apply | BH 11.1 11.6 |
| 15. Places you never return to | 14 | Sort states into passing and staying ones, and find how long a chain lasts | apply | BH 11.2 |
| 16. Settling into a pattern | 14 | Find and interpret a stationary distribution | apply | BH 11.3 |
| 17. Backwards looks the same | 14 | Use reversibility to find a stationary distribution | apply | BH 11.4 11.5~ |
| 18. How pages are ranked | 13 | Explain and compute a page rank | apply | BH 11.3 |
| 19. Answers by wandering | 14 | Sample from a distribution with Metropolis-Hastings | apply | BH 12.1 |
| 20. Steps too big, steps too small | 14 | Judge a sampler by its trace, and tune its steps | apply | BH 12.1 12.4 |
| 21. Looking for the best | 13 | Use random swaps to look for the best choice | apply | BH 12.1 |
| 22. One coordinate at a time | 14 | Sample with Gibbs | apply | BH 12.2 12.3~ 12.4 |
| 23. If you know how many | 14 | Condition a Poisson process on its count | apply | BH 13.1 13.2 |
| 24. Splitting and merging | 15 | Merge and split streams of arrivals | apply | BH 13.2 |
| 25. Events on a map | 15 | Work with random points on a plane, and find the nearest | apply | BH 13.3 13.4~ 13.5 |

#### Unit 11: A belief that learns

Everything comes together: predict with a matrix, spread with a covariance, correct with Bayes. That is a Kalman filter. 26 lessons, 349 minutes.

| Lesson | Min | Objective | Level | Sources |
|---|---|---|---|---|
| 1. Between two readings | 12 | Blend two readings of unequal quality, and say why the answer lies between them | apply | LA 2.1 |
| 2. Guess, read, correct | 13 | Blend a prediction with a reading, using one number for trust | apply | LA 2.1 |
| 3. Learn the speed as well | 14 | Run a g-h filter by hand and in code | apply | LA 2.1 2.2 2.3 2.5~ |
| 4. A calm filter or a quick one | 13 | Choose g and h for a job | create or judge | LA 2.4 2.9 2.10 |
| 5. Three ways to go wrong | 13 | Recognise ringing, lag and leftover noise, and name the cause of each | understand | LA 2.6 2.7 2.8 2.11 |
| 6. One word, and a map | 12 | Narrow down a position with a perfect sensor and a few steps | apply | LA 3.1 3.2 |
| 7. A sensor that sometimes lies | 14 | Update a histogram of positions: multiply, then make it add up to 1 | apply | LA 3.3 |
| 8. Evidence that adds up | 13 | Turn multiplications into sums with logarithms | apply | LA 3.3; BH 2.6 |
| 9. Moving makes it blurry | 13 | Predict a histogram of positions after an uncertain step | apply | LA 3.4 3.5 |
| 10. Feel, roll, feel, roll | 14 | Run a discrete Bayes filter, and say how it gets over a wrong reading | apply | LA 3.6 3.7 |
| 11. Two humps can be honest | 12 | Decide between a grid and a single bell, and work out what a grid costs | create or judge | LA 3.8 3.9~ 3.10~ |
| 12. Multiply two bells | 14 | Derive the product of two Gaussians by hand | apply | LA 6.3; ST 8.6 |
| 13. Narrower every time | 13 | Explain why a second reading always narrows the belief, even when it disagrees | understand | LA 6.3 |
| 14. One reading at a time | 14 | Update an average and a line without keeping the old readings | apply | LA 6.1^ 6.2 6.4; ST 4.3 |
| 15. Ninety-five in a hundred, this time | 13 | Say what a belief promises about this one case, and what a confidence interval promises | understand | LA 6.4; BH 10.4 |
| 16. Moving adds doubt | 12 | Predict a bell: shift it, and add the variances | apply | LA 6.5 |
| 17. Your first Kalman filter | 15 | Run predict and update by hand and in code | apply | LA 6.5 6.6~ |
| 18. The gain is a ratio | 13 | Work out the gain from two variances, and link it to g | apply | LA 6.7 |
| 19. Where the doubt settles | 13 | Find the variance a filter settles at, and spot a smug filter | apply | LA 6.7 6.8~ |
| 20. Set the two knobs | 14 | Choose R from a log at rest, and Q by checking the surprises | create or judge | LA 6.8 6.9~ |
| 21. What a filter can’t do | 13 | Foresee how a filter copes with a bad start, heavy noise and a bend | create or judge | LA 6.10^ 6.11~ |
| 22. Two clouds make a smaller one | 14 | Combine two beliefs in the plane | apply | LA 7.2; ST 8.6 |
| 23. Guess with a matrix | 14 | Predict a state and its covariance with a matrix | apply | LA 7.1 7.2 8.1^ |
| 24. Speed out of nowhere | 14 | Explain how a covariance lets a filter estimate what nobody measures | understand | LA 7.3 |
| 25. Five lines | 15 | Run the matrix form of the Kalman filter by hand | apply | LA 7.4^ 7.5^ |
| 26. Is it honest? | 15 | Build the module’s project in NumPy, and test whether the filter knows how wrong it is | create or judge | LA 7.4^ 7.5^ 8.1^; ST 6.4 |

<!-- outline:end -->

## 4. Capstone

The project of the catalog, done as three pages of the notebook and one short program:

1. The product of two Gaussians, derived with every step, and checked against numbers.
2. The ellipse of a 2×2 covariance matrix, drawn from its eigenvectors, with the share of points inside it counted.
3. A Kalman filter for one number and then for position and speed, and one page that says what the gain means.

**Rubric:** each derivation starts from a definition; each result is checked in NumPy; the drawing agrees with the numbers; the last page could be read by somebody who has not done the module.
