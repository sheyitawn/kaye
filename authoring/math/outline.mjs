// The plan of the Maths On-Ramp. One line per lesson: Title | minutes | level | objective | sections.
// ST = Strang, BH = Blitzstein & Hwang, LA = Labbe (chapters as printed in his contents), EL = Essence of Linear Algebra (video number).
// A plain number is taught in full, ~ is short, ^ is overview only.
export const levels = { R: 'remember', U: 'understand', A: 'apply', C: 'create or judge' }

export const units = [
  {
    title: 'Vectors and machines',
    why: 'A boat’s position, a force, a photo: all are lists of numbers. A matrix is a machine that turns one list into another.',
    lessons: `
Arrows and lists | 12 | U | Read a vector as an arrow and as a list, and add and scale it both ways | ST 1.1; EL 1
Mixing two arrows | 13 | A | Reach a target as a combination of vectors, and say what a set of vectors can reach | ST 1.1; EL 2
How long, how far | 12 | A | Work out lengths, distances and unit vectors | ST 1.2
One number for "how much along" | 13 | A | Use the dot product to test right angles and to measure work and speed along a line | ST 1.2; EL 9
Angles between anything | 13 | A | Find the angle between two vectors in any number of dimensions | ST 1.2
A matrix is a machine | 13 | U | Work out a matrix times a vector by columns and by rows | ST 1.3; EL 3
Moving the whole plane | 14 | A | Read what a 2×2 matrix does from where it puts the two unit arrows, and write one for a wanted move | ST 7.1 7.2~; EL 3 8^
One machine after another | 14 | A | Multiply matrices and explain why the order matters | ST 2.4; EL 4 5^
Four ways to multiply | 13 | A | Choose the view of a matrix product that makes a problem easy, and use the transpose | ST 2.4 2.7~
How much it stretches: the determinant | 13 | A | Read the determinant as an area with a sign | ST 5.1~ 5.3~; EL 6
Three dimensions and the cross product | 13 | A | Use the cross product for torque, normals and areas | ST 5.3; EL 5 10 11^
Shifting with one more number | 12 | A | Write moves and turns as one matrix with an extra row | ST 8.7; EL 8`,
  },
  {
    title: 'Solving for the unknown',
    why: 'Four motors must add up to one force. Which thrusts do it? Sometimes one answer, sometimes none, sometimes endlessly many.',
    lessons: `
Two pictures of the same equations | 13 | U | See a system of equations as crossing lines and as a mix of columns | ST 2.1
Clearing the unknowns, one by one | 14 | A | Solve three equations by elimination and back substitution | ST 2.2
When it breaks | 12 | A | Tell a swap from a real breakdown, and none from endlessly many | ST 2.2; EL 7~
Elimination, written down | 14 | A | Factor a matrix into L and U and solve again and again cheaply | ST 2.3 2.6 2.7~
Undoing a matrix | 13 | A | Find an inverse, and say when there is none and when not to compute it | ST 2.5; EL 7
What a matrix can reach | 13 | U | Test whether a target lies in the column space | ST 3.1; EL 7
What a matrix throws away | 14 | A | Find the null space and the rank from the reduced form | ST 3.2 3.3; EL 7
All the answers | 13 | A | Write the complete solution of Ax = b | ST 3.4
Just enough vectors | 13 | A | Test independence and find a basis and its dimension | ST 3.5
Four spaces, one picture | 13 | U | Place the four subspaces and their dimensions for any matrix | ST 3.6
Determinants by hand | 13 | A | Work out a determinant by pivots and by cofactors, and use it for volumes | ST 5.1 5.2 5.3; EL 12~
Pipes, wires and trusses | 13 | U | Set up the matrix of a network and read its balance laws | ST 8.1~ 8.2
When the numbers wobble | 13 | A | Use the condition number to say how far a solution can be trusted | ST 9.1 9.2 9.3^`,
  },
  {
    title: 'The nearest answer',
    why: 'Real measurements never agree. The best compromise is a shadow: the point of what you can reach that lies nearest to what you saw.',
    lessons: `
Spaces at right angles | 12 | U | Say which subspaces are perpendicular and why | ST 4.1
A shadow on a line | 13 | A | Project a vector onto a line and find the error | ST 4.2
A shadow on a plane | 14 | A | Derive the normal equations and the projection matrix | ST 4.2
More measurements than unknowns | 14 | A | Find the least squares answer of an overfull system | ST 4.3; LA 4^
Fitting your boat’s drag | 14 | A | Fit lines and curves to a log and read the errors | ST 4.3
Trust some more than others | 13 | A | Weight measurements by how good they are | ST 8.6
Unit arrows at right angles | 13 | A | Use orthonormal columns, and recognise rotations and reflections | ST 4.4
Making right angles: Gram-Schmidt | 13 | A | Turn a basis into an orthonormal one and factor A = QR | ST 4.4
Someone else’s axes | 13 | A | Change a vector and a matrix from one basis to another | ST 7.2 7.3~; EL 13
Waves as arrows | 12 | U | Read Fourier coefficients as shadows; see what linear programming adds | ST 8.5 8.4^; EL 16^`,
  },
  {
    title: 'Directions that stay',
    why: 'Every matrix turns most arrows. The few it only stretches tell you how it behaves in the long run.',
    lessons: `
Arrows that keep their line | 12 | U | Recognise an eigenvector and its eigenvalue | ST 6.1; EL 14
Finding them | 14 | A | Work out eigenvalues and eigenvectors of a 2×2 matrix, with trace and determinant as a check | ST 6.1; EL 14 15~
Numbers that turn | 14 | A | Calculate with complex numbers as lengths and angles | ST 10.1
When nothing keeps its line | 12 | U | Read a complex pair of eigenvalues as a turn and a stretch | ST 6.1 10.1
The hundredth step | 14 | A | Diagonalise a matrix and use it for powers | ST 6.2
Where the crowd ends up | 13 | A | Find the steady state of a Markov matrix | ST 8.3
Change without steps | 14 | A | Solve a linear differential equation with eigenvectors | ST 6.3
Symmetric matrices | 13 | U | State and use what is special about symmetric matrices | ST 6.4
Bowls, saddles and energy | 14 | A | Test whether a matrix is positive definite in four ways | ST 6.5
An ellipse from a matrix | 13 | A | Draw the ellipse of a symmetric matrix from its eigenvectors | ST 6.5
Every matrix is turn, stretch, turn | 14 | A | Find and read a singular value decomposition | ST 6.7
What matters most | 14 | A | Use singular values to compress data and to solve what can’t be solved | ST 6.7 7.3
Same machine, other clothes | 14 | U | Say what similar matrices share, and how computers find eigenvalues with them | ST 6.6 9.3~
The fast Fourier transform | 14 | U | Say what Hermitian and unitary matrices are, and why the FFT is fast | ST 10.2 10.3`,
  },
  {
    title: 'Slopes, sums and areas',
    why: 'Speed is a slope. Distance is an area. With those two ideas and a few sums you can read every equation that follows.',
    lessons: `
Sets and functions | 13 | U | Read set notation and functions, and undo a function | BH A.1 A.2
Slopes | 14 | A | Work out a slope from its meaning and read it as a rate | BH A.2~
Rules for slopes | 14 | A | Differentiate products and chains | BH A.2~
Highest, lowest, and bent | 13 | A | Find a highest or lowest point and say which way a curve bends | BH A.2~ A.9~
Growth and logarithms | 14 | A | Use e and the logarithm to turn products into sums | BH A.2 A.8~
Adding many things | 14 | A | Work with sums, geometric series and factorials | BH A.8 A.2~
A curve seen from close by | 13 | A | Approximate a function by its Taylor polynomial | BH A.8
Areas | 14 | A | Work out an integral as an area and as the undoing of a slope | BH A.7~
Tricks for areas | 14 | A | Substitute, integrate by parts, use symmetry and recognise a known area | BH A.7~ A.9 A.2~
Slopes in many directions | 14 | A | Find partial derivatives, the gradient, the Jacobian and the Hessian | BH A.6 8.1~
Areas over a plane | 14 | A | Set up a double integral, and change its variables | BH A.7 A.3~
Step by step, or smoothly | 14 | A | Solve a simple difference and a simple differential equation, and check an answer | BH A.4 A.5 A.10`,
  },
  {
    title: 'Counting and belief',
    why: 'How sure should you be, before and after you have looked? Probability is the arithmetic of that.',
    lessons: `
Pebbles | 13 | U | Describe an experiment by its outcomes and events | BH 1.1 1.2
Equally likely? | 13 | A | Use the naive definition, and say when it fails | BH 1.3
How to count | 14 | A | Count with the multiplication rule, with and without repeats | BH 1.4
Choosing k from n | 14 | A | Count choices in which the order doesn’t matter | BH 1.4
One pile, counted twice | 13 | A | Prove an identity with a story, and count with walls and dots | BH 1.4 1.5
Same birthday | 14 | A | Work out the chance of a coincidence | BH 1.4 1.8~
The rules of the game | 15 | A | Derive results from the axioms, with inclusion-exclusion | BH 1.6 1.7~
After you have looked | 14 | A | Work out a conditional probability | BH 2.1 2.2
Bayes’ rule | 14 | A | Turn a conditional probability round | BH 2.3
Split it into cases | 14 | A | Use the law of total probability | BH 2.3
The alarm that cries wolf | 14 | C | Judge a detector by its base rate, with odds | BH 2.3
Two readings, one belief | 14 | A | Update again and again, in any order | BH 2.4 2.6
Independent, or not | 14 | A | Tell independence from conditional independence | BH 2.5
Condition on what you wish you knew | 14 | A | Solve a problem by splitting on what you’d like to know | BH 2.7 2.10~
One step, then the same again | 13 | A | Set up and solve an equation from the first step | BH 2.7
Traps | 14 | C | Spot the prosecutor’s fallacy and Simpson’s paradox | BH 2.8 2.9~`,
  },
  {
    title: 'Numbers from chance',
    why: 'Turn outcomes into numbers, and you can ask what to expect and how far off you will be.',
    lessons: `
A number that isn’t decided yet | 13 | U | Say what a random variable is and what its distribution is | BH 3.1 3.2
Yes or no, n times | 14 | A | Use the binomial distribution | BH 3.3
Drawing without putting back | 15 | A | Use the hypergeometric and the uniform distribution | BH 3.4 3.5
When it hardly matters | 13 | A | Choose between binomial and hypergeometric, and test two groups against luck | BH 3.9
How much lies below | 14 | A | Use a cumulative distribution function | BH 3.6
Functions of a random number | 14 | A | Find the distribution of a function of a random variable | BH 3.7
Independent numbers | 14 | U | Tell "same distribution" from "same number", and use i.i.d. | BH 3.8 3.10~
What to expect | 15 | A | Work out an expectation and use its linearity | BH 4.1 4.2
How long until it works | 15 | A | Use the geometric and negative binomial distributions | BH 4.3
The full set, and a game without end | 14 | A | Cut a wait into stages, and say when the average may not be put inside | BH 4.3
Count with ones and zeros | 14 | A | Solve hard expectations with indicators | BH 4.4
Adding up the tails | 15 | A | Work out an average from its tails, and prove that something exists | BH 4.4 4.9^
How far off | 14 | A | Work out the expectation of a function, a variance and a standard deviation | BH 4.5 4.6
Rules for spread | 15 | A | Shift, stretch and add variances, and say when they don’t add | BH 4.6
Rare things, many chances | 14 | A | Use the Poisson distribution, and say when it fits | BH 4.7
Rare things add up, and split | 13 | A | Add Poissons, split them, and move between the three counting distributions | BH 4.7 4.8
Let the computer roll | 14 | A | Check an answer by simulation in Python | BH 3.11~ 4.10~ 4.11~`,
  },
  {
    title: 'The bell curve and its neighbours',
    why: 'Position, time and voltage can take any value. Then chance is an area, and one shape turns up more than any other.',
    lessons: `
Chance as an area | 13 | A | Work with a density | BH 5.1; LA 5.1^
Slope and area | 14 | A | Move between a density and its running total | BH 5.1
What to expect from a curve | 14 | A | Work out averages from a density | BH 5.1 5.3
Anywhere, equally | 13 | A | Use the uniform distribution, shift it and scale it | BH 5.2
Every distribution from one | 14 | A | Make any distribution from a uniform one | BH 5.3
The bell curve | 14 | U | Say what each part of the normal density does | BH 5.4; LA 5.2
Shift it, stretch it | 13 | A | Use the normal distribution by standardising | BH 5.4; LA 5.3 5.4~
One, two, three sigma | 15 | A | Turn a spread into a chance and back, by hand and in Python | BH 5.4; LA 5.6 5.7~
Waiting, with no memory | 14 | A | Use the exponential distribution | BH 5.5
Events in time | 14 | A | Move between counts and waiting times in a Poisson process | BH 5.6 13.1
Why you always get the long gap | 13 | A | Tell an average over gaps from an average over people | BH 5.5
The first and the last | 13 | A | Work out when the first and the last of several parts fail | BH 5.6
Who comes first | 12 | A | Use symmetry instead of an integral | BH 5.7 5.8~
Mean, median, mode | 13 | A | Choose the centre that fits the question | BH 6.1
Lopsided and heavy | 14 | A | Read skewness and kurtosis, and say when the bell is the wrong shape | BH 6.2
Not every curve is a bell | 14 | A | Choose between log-normal, Weibull and folded normal | BH 5.4 6.5
From a sample to the truth | 14 | A | Estimate moments from data, and explain the n − 1 | BH 6.3 5.9~ 6.9~
The most likely bell | 14 | A | Find the most likely parameters, and say why that is least squares | BH 5.4; ST 4.3
A fingerprint of a distribution | 14 | A | Use moment generating functions | BH 6.4 6.5
Adding independent numbers | 14 | A | Show why normals add up to a normal, and Poissons to a Poisson | BH 6.6 6.7 6.8~; LA 5.5`,
  },
  {
    title: 'Several at once',
    why: 'Position and speed are never wrong independently. Knowing how two errors hang together is what lets one sensor correct another.',
    lessons: `
Two numbers at a time | 14 | A | Move between joint, marginal and conditional tables | BH 7.1
Chance over a plane | 14 | A | Find chances and margins from a density over a plane | BH 7.1
Cut, and make the area 1 | 14 | A | Condition a density on a measured value | BH 7.1
Bayes for things you measure | 15 | A | Update a belief with a measurement | BH 7.1
How far apart, on average | 13 | A | Work out expectations of two variables | BH 7.2
Moving together | 14 | A | Work out covariance | BH 7.3
A number without units | 14 | A | Work out correlation and the spread of linked sums | BH 7.3
What correlation doesn’t see | 13 | C | Say what a correlation does and does not tell you | BH 7.3
Several kinds of outcome | 13 | A | Use the multinomial distribution | BH 7.4
The covariance matrix | 14 | A | Push a covariance through a matrix | ST 8.6; LA 7.2
Weights for linked errors | 13 | A | Combine readings whose errors are linked | ST 8.6
The bell in two dimensions | 14 | A | Use the multivariate normal and its margins | BH 7.5 7.6~ 7.7~; LA 7.1^ 7.2
One number corrects the other | 14 | A | Condition a normal cloud on a reading | BH 7.5 9.5; LA 7.2
The error ellipse | 14 | A | Draw the ellipse of a covariance matrix, and count how often the truth lies inside | LA 7.2; ST 6.5~
Stretching a density | 13 | A | Change one variable | BH 8.1
Stretching a patch | 14 | A | Change several variables with a Jacobian | BH 8.1
Adding is smearing | 13 | A | Find the density of a sum by convolution | BH 8.2
A belief about a chance | 14 | A | Learn a success rate with the Beta distribution | BH 8.3
Waiting for the nth | 14 | A | Use the Gamma distribution and its link with the Beta | BH 8.4 8.5
A belief about a rate | 13 | A | Learn a rate, and forecast a count | BH 8.4 9.6
First, middle, last | 13 | A | Find the distribution of the smallest, the middle and the largest | BH 8.6 8.7~ 8.8~
The average, given what you know | 14 | A | Work out averages given an event | BH 9.1
An average that’s still random | 13 | A | Use conditional expectation as a random variable | BH 9.2 9.3
Two kinds of spread | 13 | A | Split a variance by cases | BH 9.5 9.6 9.7~ 9.8~
The best guess is a shadow | 14 | U | See the conditional expectation as a projection | BH 9.4 9.3~; ST 4.2~`,
  },
  {
    title: 'In the long run',
    why: 'One toss says nothing. A million say a great deal. Here is how much, and what happens when each step depends on the last.',
    lessons: `
A bent rule and an average | 14 | A | Say on which side of the truth the rule of an average lies | BH 10.1
How surprised should you be? | 14 | A | Measure surprise in bits, and what a wrong belief costs | BH 10.1
Limits without details | 14 | A | Bound a chance from an average and a spread | BH 10.1
Limits that bite | 13 | A | Tighten a bound with Chernoff, and bound the chance of none | BH 10.1
Averages settle down | 13 | A | State the law of large numbers, and find how many readings are enough | BH 10.2
The coin pays nothing back | 13 | U | Tell what evens out in the long run from what doesn’t | BH 10.2 10.3
Areas from rain | 13 | A | Estimate an area or an average with random numbers, and its error | BH 10.2 10.6
Why the bell is everywhere | 14 | A | Explain the central limit theorem, and when it needs patience | BH 10.3
A hundred things at once | 14 | A | Estimate a sum with the bell | BH 10.3
Rich on average, broke in fact | 14 | A | Tell the average growth from the typical one, and choose a stake | BH 10.3
Squared errors | 14 | A | Use the chi-square distribution to check errors | BH 10.4
Judging by a few readings | 14 | A | Give a range for an average with Student’s t | BH 10.4 10.5~
One step remembers one step | 14 | A | Model a system as a Markov chain | BH 11.1
Many steps at once | 13 | A | Work out where a chain is after several steps | BH 11.1 11.6
Places you never return to | 14 | A | Sort states into passing and staying ones, and find how long a chain lasts | BH 11.2
Settling into a pattern | 14 | A | Find and interpret a stationary distribution | BH 11.3
Backwards looks the same | 14 | A | Use reversibility to find a stationary distribution | BH 11.4 11.5~
How pages are ranked | 13 | A | Explain and compute a page rank | BH 11.3
Answers by wandering | 14 | A | Sample from a distribution with Metropolis-Hastings | BH 12.1
Steps too big, steps too small | 14 | A | Judge a sampler by its trace, and tune its steps | BH 12.1 12.4
Looking for the best | 13 | A | Use random swaps to look for the best choice | BH 12.1
One coordinate at a time | 14 | A | Sample with Gibbs | BH 12.2 12.3~ 12.4
If you know how many | 14 | A | Condition a Poisson process on its count | BH 13.1 13.2
Splitting and merging | 15 | A | Merge and split streams of arrivals | BH 13.2
Events on a map | 15 | A | Work with random points on a plane, and find the nearest | BH 13.3 13.4~ 13.5`,
  },
  {
    title: 'A belief that learns',
    why: 'Everything comes together: predict with a matrix, spread with a covariance, correct with Bayes. That is a Kalman filter.',
    lessons: `
Between two readings | 12 | A | Blend two readings of unequal quality, and say why the answer lies between them | LA 2.1
Guess, read, correct | 13 | A | Blend a prediction with a reading, using one number for trust | LA 2.1
Learn the speed as well | 14 | A | Run a g-h filter by hand and in code | LA 2.1 2.2 2.3 2.5~
A calm filter or a quick one | 13 | C | Choose g and h for a job | LA 2.4 2.9 2.10
Three ways to go wrong | 13 | U | Recognise ringing, lag and leftover noise, and name the cause of each | LA 2.6 2.7 2.8 2.11
One word, and a map | 12 | A | Narrow down a position with a perfect sensor and a few steps | LA 3.1 3.2
A sensor that sometimes lies | 14 | A | Update a histogram of positions: multiply, then make it add up to 1 | LA 3.3
Evidence that adds up | 13 | A | Turn multiplications into sums with logarithms | LA 3.3; BH 2.6
Moving makes it blurry | 13 | A | Predict a histogram of positions after an uncertain step | LA 3.4 3.5
Feel, roll, feel, roll | 14 | A | Run a discrete Bayes filter, and say how it gets over a wrong reading | LA 3.6 3.7
Two humps can be honest | 12 | C | Decide between a grid and a single bell, and work out what a grid costs | LA 3.8 3.9~ 3.10~
Multiply two bells | 14 | A | Derive the product of two Gaussians by hand | LA 6.3; ST 8.6
Narrower every time | 13 | U | Explain why a second reading always narrows the belief, even when it disagrees | LA 6.3
One reading at a time | 14 | A | Update an average and a line without keeping the old readings | LA 6.1^ 6.2 6.4; ST 4.3
Ninety-five in a hundred, this time | 13 | U | Say what a belief promises about this one case, and what a confidence interval promises | LA 6.4; BH 10.4
Moving adds doubt | 12 | A | Predict a bell: shift it, and add the variances | LA 6.5
Your first Kalman filter | 15 | A | Run predict and update by hand and in code | LA 6.5 6.6~
The gain is a ratio | 13 | A | Work out the gain from two variances, and link it to g | LA 6.7
Where the doubt settles | 13 | A | Find the variance a filter settles at, and spot a smug filter | LA 6.7 6.8~
Set the two knobs | 14 | C | Choose R from a log at rest, and Q by checking the surprises | LA 6.8 6.9~
What a filter can’t do | 13 | C | Foresee how a filter copes with a bad start, heavy noise and a bend | LA 6.10^ 6.11~
Two clouds make a smaller one | 14 | A | Combine two beliefs in the plane | LA 7.2; ST 8.6
Guess with a matrix | 14 | A | Predict a state and its covariance with a matrix | LA 7.1 7.2 8.1^
Speed out of nowhere | 14 | U | Explain how a covariance lets a filter estimate what nobody measures | LA 7.3
Five lines | 15 | A | Run the matrix form of the Kalman filter by hand | LA 7.4^ 7.5^
Is it honest? | 15 | C | Build the module’s project in NumPy, and test whether the filter knows how wrong it is | LA 7.4^ 7.5^ 8.1^; ST 6.4`,
  },
]

