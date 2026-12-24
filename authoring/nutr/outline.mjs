// The plan of Food Science, Nutrition & Lifestyle. One line per lesson: Title | minutes | level | objective | sections.
// HN = Human Nutrition, 2020 ed. (Hawai‘i), EX = Exercise Physiology (MacIntosh), IN = Intermediate Nutrition (Lindshield),
// NA = Principles of Nutritional Assessment (Gibson), PS = Psychology 2e (OpenStax), CC = Chemistry of Cooking (Rodriguez-Velazquez).
// GF = a study or an official document; the list is in build-plan.mjs.
// A plain number is taught in full, ~ is short, ^ is overview only.
export const levels = { R: 'remember', U: 'understand', A: 'apply', C: 'create or judge' }

export const units = [
  {
    title: 'Your plate in numbers',
    why: 'You can’t change what you haven’t looked at. Seven days of honest notes, and a way to read them.',
    lessons: `
Six kinds of nutrient | 12 | U | Name the six classes of nutrient and say what each one does for you | HN 1.1 1.2; IN 1.1
Where the calories are | 13 | A | Work out the energy of a food from its grams of carbohydrate, protein, fat and alcohol | HN 1.1 1.3 8.1~; IN 1.1
Read the back of the packet | 13 | A | Read a nutrition label per serving, per 100 g and per packet | HN 12.3 1.3; GF nafdac-label
What the front of the packet may say | 12 | C | Judge a claim on a packet against its ingredients and numbers | HN 12.3; GF nafdac-label
Four groups | 13 | A | Sort foods into the four NOVA groups from their ingredients | GF monteiro-2019
A day in Lagos, sorted | 13 | C | Sort a whole day of eating and say where the group matters and where it misleads | GF monteiro-2019 petrikova-2023 iheme-2025 olagunju-2026 sanni-1999 usda-fdc
How much is that? | 12 | A | Estimate a portion with hands and spoons, and check yourself on a scale | HN 12.3 12.5; NA 3.1 3.2~
How much do I need? | 13 | U | Tell the average need, the recommended intake, the adequate intake and the upper limit apart | HN 12.1^ 12.2; IN 8.4; NA 5.1 5.2^ 5.3^ 5.4^ 5.5 5.6^ 5.7~ 5.8 5.9^
A plate that works | 12 | A | Plan a day by adequacy, balance, moderation and variety | HN 1.5 12.4 12.5 12.6~ 12.7; GF dga-2026 olagunju-2026
Start the log | 13 | A | Set up a seven-day food log that you can keep | NA 3.1 3.3; HN 1.7~; GF levinson-2017
What the log gets wrong | 13 | C | Name the errors of a food log, and their direction | NA 4.1 4.2 4.3 4.4 4.5; HN 1.7
Why you eat what you eat | 12 | U | Say which forces besides hunger choose your food | HN 1.4 8.4~`,
  },
  {
    title: 'Who says so?',
    why: 'Coffee kills, coffee saves. Before the first piece of advice comes the question of how anybody could know.',
    lessons: `
A question that can fail | 12 | U | Turn a claim about food into a hypothesis that a study could refute | HN 1.6; IN 1.1~; GF batubo-2023
Watching people | 14 | U | Tell cohort, case-control and cross-sectional studies apart, and say what each can show | HN 1.7; IN 1.2; EX 19.1; GF batubo-2023
Something else explains it | 14 | A | Find the confounder behind a link, and say what adjusting can and can’t do | IN 1.2 1.7; EX 19.1; GF young-karr-2011 cochrane-handbook atbc-caret stadelmaier-2024 schwingshackl-2021
The coin decides | 13 | U | Explain what random allocation does that no adjustment can | HN 1.7; IN 1.4; EX 19.1; GF ioannidis-2018 consort-2025 predimed-2018 cochrane-handbook
Blind, crossed over, washed out | 14 | A | Choose a control, blinding and a crossover for a food study | IN 1.4; GF hall-2019 dicken-2025 cochrane-handbook
From a dish to a mouse to you | 13 | C | Say how far a result from cells or animals carries | IN 1.3; EX 1.8
Double the risk of what? | 15 | A | Turn a relative risk into an absolute one, and into a number needed to treat | IN 1.2 1.5; EX 19.1; GF iarc-2015 english-2015 klein-2011 cochrane-handbook batubo-2023
Could it be chance? | 15 | A | Read a confidence interval and a p-value without saying more than they do | IN 1.5; EX 1.5; GF asa-2016 hall-2019 batubo-2023 cochrane-handbook
Test enough and something shines | 13 | C | Spot a result that was picked out of many | IN 1.5 1.7; GF schoenfeld-2013 klein-2011 consort-2025
How a result gets printed | 13 | U | Follow a study from the lab to peer review, and see what never gets printed | IN 1.6; HN 1.7~; EX 1.5; GF schmucker-2014 consort-2025 cochrane-handbook
All the studies at once | 15 | A | Read a forest plot, and say what a meta-analysis can’t repair | IN 1.7; GF batubo-2023 cochrane-handbook
Who paid, and who ate? | 15 | C | Weigh funding, self-reports and what replaced the food | IN 1.2 1.7; EX 19.1; GF lesser-2007 lundh-2017 fat-harvard
Read one paper, start to end | 15 | C | Read a trial and write its verdict in five lines | IN 1.6 1.7; HN 1.6; GF hall-2019 dicken-2025 consort-2025`,
  },
  {
    title: 'From the plate to the blood',
    why: 'A mouthful of jollof is still outside your body. Here’s the route it takes, and what decides what gets in.',
    lessons: `
A tube with a purpose | 13 | U | Place the organs of digestion in order and give each one its job | HN 2.1 2.2 2.3; IN 3.1; GF asnicar-2021 ap-23
Mouth to stomach | 13 | U | Follow a bite through chewing, swallowing and the stomach | HN 2.3; IN 3.2 3.3; GF cassady-2009 parker-2017 ap-23
Acid, and what guards against it | 14 | U | Explain how the stomach digests without digesting itself, and how an ulcer starts | IN 3.3 5.1; HN 18.4~; GF marshall-1984 marshall-1985 hooi-2017 niddk-gut
Where the work is done | 15 | U | Say what bile, bicarbonate and the enzymes of the pancreas each do | HN 2.3; IN 3.4 3.5 5.2~; GF ap-23
A carpet of folds | 14 | A | Work out what folds, villi and microvilli do to the area | HN 2.3; IN 3.4 4.1; GF helander-2014
Four ways through a wall | 15 | A | Tell diffusion, helped diffusion, pumped transport and swallowing apart | IN 4.1 4.2 4.3 4.4; GF ap-23
Two roads out | 14 | U | Say which nutrients go through the liver first and which take the lymph | IN 4.4 4.6 4.7; HN 2.4~
Tenants in the last stretch | 15 | U | Explain what bacteria make of what you can’t digest, and when a microbe in a bottle has earned its name | IN 3.6; HN 2.3; GF sender-2016 sonnenburg-2021 fermented-foods-2021 obafemi-2022 probiotics-cdiff-2025
Blood, kidneys, and the way out | 15 | U | Follow a nutrient round the blood and a waste product out | HN 2.4 2.8 2.6~; GF ap-25 ap-19-4 niddk-gut
Who gives the orders? | 14 | U | Say how nerves and hormones steer digestion | HN 2.5~ 2.7; IN 3.4; GF ap-23
When the gut complains | 15 | A | Tell reflux, irritable bowel, inflammation and coeliac disease apart by their causes | HN 18.4; IN 5.3 5.4~ 5.5 5.6~ 5.7^; GF valentini-2023 monash-fodmap niddk-gut
Lactose and gluten: how much, not whether | 15 | A | Work out how much milk sugar goes down well, and say what a blind test found about wheat | HN 18.4; IN 5.5; CC 6.6~; GF shaukat-2010 efsa-lactose-2010 storhaug-retraction anguita-ruiz-2020 mattar-2012 vicente-2019 singh-2018 skodje-2018
Allergy, and tests worth having | 15 | C | Tell an allergy from an intolerance, and a test from a fashion | HN 18.4 18.2~; GF venter-2025 stapel-2008 leap-2015 fda-allergens`,
  },
  {
    title: 'Sugar, starch and fibre',
    why: 'Garri, bread and Coke become the same molecule in the end. What differs is how fast, and what comes with it.',
    lessons: `
From one ring to a thousand | 13 | U | Tell sugars, starch, glycogen and fibre apart by how they’re built | HN 4.1; IN 2.1
Cut to pieces | 13 | U | Follow starch and sugar down to glucose, and say which enzyme cuts what | HN 4.2; IN 3.5~ 4.4; GF ap-17-9 atkinson-2008
Two hormones, one level | 15 | U | Explain with a control loop how insulin and glucagon hold blood sugar | HN 4.2; IN 4.5; PS 14.3^; GF wasserman-2009 shah-2019 ap-17-9 niddk-diabetes
What glucose is for | 14 | U | Say where glucose goes: used, stored or turned into something else | HN 4.3; IN 6.2~ 7.4~; EX 11.2; GF jensen-2011 rothman-1991 owen-1967 woerle-2003 ap-17-9
How high, how long | 15 | A | Work out a glycaemic load, and say why the index alone misleads | IN 4.5; HN 4.2 4.5~; EX 11.2; GF atkinson-2008 kouame-2015 oboh-agu-2010 okoduwa-2023 shukla-2017 buffey-2022 sacks-2014 jenkins-2021 harvard-starch
Same meal, two people | 14 | C | Judge a glucose monitor’s curve in a healthy person | GF hall-2018-cgm zeevi-2015 shah-2019 hengist-2025 niddk-diabetes
Food for somebody else: fibre | 15 | A | Tell kinds of fibre apart, and plan a day with enough | HN 4.1 4.4; IN 2.1; GF reynolds-2019 brown-1999 haber-1977 who-fibre-2023 niddk-diabetes
Hot rice, cold rice | 14 | A | Explain resistant starch, and what cooking and cooling do to it | HN 4.1; CC 1.5; GF raigond-2015 sonia-2015 siminiuc-2026 harvard-starch rice-safety
Added sugar | 15 | C | Say what trials show about sugar, and what’s only suspected | HN 4.4; GF temorenga-2013 who-sugar-2015 who-healthy-diet fda-sugar haber-1977 moynihan-2014 deruyter-2012 imamura-2015 gracner-2024 hoover-1994 wolraich-1995
Sweet without sugar | 14 | C | Weigh the evidence on sweeteners | HN 4.5; IN 2.1; GF who-nss-2023 who-aspartame-2023 fda-sugar nci-sweeteners mcglynn-2022 deruyter-2012 imamura-2015 debras-2023 suez-2022
When the loop breaks | 15 | U | Tell type 1 from type 2, and explain insulin resistance | HN 18.5; IN 4.5; GF taylor-2013 lean-2018 knowler-2002 uloko-2018 niddk-diabetes cdc-low ap-17-9
How much carbohydrate? | 14 | A | Choose an amount and a kind for your day | HN 4.5; IN 8.4~; EX 11.2; GF dehghan-2017 seidelmann-2018 gardner-2018 reynolds-2019 who-fibre-2023 who-healthy-diet niddk-diabetes`,
  },
  {
    title: 'Fat',
    why: 'It was the villain for forty years. Now some call it innocent. Both leave something out.',
    lessons: `
What fat does for you | 12 | U | Give five jobs of fat in the body and two in the pan | HN 5.1 5.2 5.3; IN 2.3; CC 3.1 3.4; GF brown-2004 fernandez-elias-2015 abrante-pascual-2024
Straight and bent | 13 | U | Read a fatty acid’s name and foresee whether it’s solid | HN 5.4; IN 2.3; CC 3.1 3.3; GF pubchem abrante-pascual-2024
Two you can’t make | 12 | U | Say which fats are essential, and where they are in Lagos | HN 5.5 5.7; IN 2.3; GF lpi-efa burdge-2005 innes-2018 marklund-2019
A bent chain made straight | 12 | U | Explain what trans fats are, where they come from and what they do | HN 5.4 5.8; IN 2.3; GF who-transfat nafdac-transfat mensink-1990 desouza-2015 restrepo-2016 brandt-2017 huang-2023 gain-transfat
Oil and water | 13 | U | Follow fat from bile to chylomicron | HN 5.6; IN 2.3 3.4~ 4.7
Boats for cholesterol | 14 | U | Say what LDL, HDL and the others carry, and in which direction | HN 5.6; IN 4.7 6.3~; GF berger-2015 drouin-chartier-2020 ference-2017
From LDL to a heart attack | 14 | C | Weigh three kinds of evidence that LDL causes plaque | HN 5.9 18.5~; IN 4.7; GF ference-2017 cohen-2005 cohen-2006 ctt-2010 voight-2012 adeloye-2020 steyn-2005 lipid-pages
Swap it for what? | 14 | C | Say why the answer on saturated fat depends on what replaces it | HN 5.9; GF hooper-2020 sacks-2017 li-2015 desouza-2015 dehghan-2017 ramsden-2016 who-fibre-2023
Palm oil, groundnut oil, butter | 13 | A | Choose a cooking fat by its fatty acids and its smoke point | HN 5.3 5.8; CC 3.2^ 3.3 3.4~; GF sun-2015-palm rosqvist-2014 ismail-2018 neelakantan-2020 zeba-2006 dong-2017 abrante-pascual-2024 choe-2007 harvard-fats aha-oils gain-transfat
Read your blood test | 12 | A | Read a lipid panel, and work out LDL | HN 5.6 5.7; IN 4.7; GF friedewald-1972 nordestgaard-2016 ference-2017 lipid-pages
Fish, capsules, omega-3 | 12 | C | Compare what’s hoped of fish oil with what trials found | HN 5.7 5.10; GF abdelhamid-2020 sprague-2026 bhatt-2019 nicholls-2020 manson-2019-n3 gencer-2021 mohan-2021 olshansky-2020 doi-2021 fda-fish harvard-fats
How much, and which? | 12 | A | Plan the fats of a week | HN 5.7 5.10; GF hooper-2020-fat hellerstein-1999 acheson-1988 mcdevitt-2001 gardner-2018 who-fibre-2023 sprague-2026 lpi-efa`,
  },
  {
    title: 'Protein',
    why: 'You take down and rebuild a few hundred grams of yourself every day. The parts have to come from somewhere.',
    lessons: `
Twenty letters | 12 | U | Say what an amino acid is, and which nine you have to eat | HN 6.1 6.2; IN 2.2
A chain that folds | 12 | U | Explain why shape is everything, and what heat and acid do to it | HN 6.2 6.3; IN 2.2; EX 4.8~; GF evenepoel-1998 issa-2025
Taken apart | 12 | U | Follow a piece of fish from the stomach to the liver | HN 6.4; IN 4.6 3.5~; GF kurz-2021
Torn down and rebuilt | 13 | A | Work out a nitrogen balance, and say what it means | HN 6.4 6.6; IN 6.4~; GF kim-2020
What it does all day | 12 | R | Give seven jobs of protein, with an example of each | HN 6.5 6.7
Beans and rice | 14 | A | Find the limiting amino acid, and fill it with a second food | HN 6.8; IN 2.2; GF fao-diaas-2013 tenhave-2020 kapravelou-2020 anyango-2011
How much? | 14 | A | Work out your protein for health, for muscle and for old age | HN 6.8; EX 11.4; GF morton-2018 bauer-2013 rand-2003 longland-2016 tenhave-2020
Spread out or all at once? | 12 | C | Weigh the evidence on timing and amount per meal | EX 11.4 11.13~; GF schoenfeld-aragon-2018 trommelen-2023 timing-2013
Too little | 13 | U | Explain kwashiorkor and marasmus, and why nobody can say it’s only the protein | HN 6.6; GF golden-2015 coulthard-2015 ciliberto-2005 sullivan-2006 smith-2013 trehan-2013 nackers-2026 tickell-2016 abitew-2021 who-sam
Too much? | 12 | C | Check three warnings about protein: kidneys, bones, wasted | HN 6.6; GF devries-2018 shams-white-2017 bray-2012 feskanich-1996 naghshi-2020 kdigo-2024 ckd-nigeria-2018
Without meat | 13 | A | Plan a week without meat that lacks nothing | HN 6.8 18.2~; GF mariotti-2019 hevia-2021 b12-vegan
Powder | 12 | C | Decide whether you need a shake, and read its label | HN 6.8 16.7~; EX 11.14~; GF philips-2025 bandara-2020 naeimi-2024 supplement-rules`,
  },
  {
    title: 'The engine',
    why: 'Bread and air go in, movement and warmth come out. In between is a wheel that turns in every cell.',
    lessons: `
One coin for everything | 12 | U | Say what ATP is, and why you turn over your own weight of it | HN 8.2; IN 6.1; EX 6.2; GF buono-2001
Small helpers | 12 | U | Explain what enzymes and coenzymes do, and why a vitamin isn’t a fuel | IN 6.1; HN 8.2 9.3~
Glucose cut in half | 13 | U | Follow glucose to pyruvate, with and without oxygen | IN 6.2; EX 6.4; HN 8.2; GF gladden-2004 gaps-u7
The wheel | 13 | U | Say what goes into the citric acid cycle and what comes out | IN 6.2; EX 6.5
A dam full of protons | 13 | U | Explain how a gradient makes ATP, and where the oxygen ends up | IN 6.2; EX 6.5; GF watt-2010 hinkle-2005 noji-1997 grundlingh-2011 nzwalo-2011 gaps-u7
Fat, two carbons at a time | 13 | A | Work out what a fatty acid yields, and why it needs more oxygen | IN 6.3; HN 5.6~
When sugar runs out | 13 | U | Explain ketones, and tell a diet from an emergency | IN 6.3 7.4; HN 18.2~; GF owen-1967 owen-1969 cahill-1976 hall-2021 dka-pages
Protein as firewood | 12 | U | Say when protein is burnt, and where its nitrogen goes | IN 6.4; HN 6.5~; GF kim-2020 gaps-u7
Fed, fasting, starving | 14 | A | Foresee which fuel is used hour by hour after the last meal | IN 7.1 7.2 7.3 7.4; HN 4.3~; GF landau-1996 rothman-1991 owen-1967 owen-1969 cahill-1976 anton-2018 dka-pages gaps-u7
Can sugar become fat? | 13 | C | Say which conversions work, which don’t, and how much each really does | IN 7.1 6.3; GF hellerstein-1999 acheson-1988 mcdevitt-2001 lammert-2000
A glass, step by step | 13 | A | Work out a blood alcohol level, and how long it takes to go | HN 7.1 7.2; IN 6.5 7.2~; GF jones-2010 maudens-2014 zakhari-2006 brooks-2009 alcohol-pages
What alcohol does | 13 | U | Name the harms of alcohol by organ and by dose | HN 7.3; GF iarc-alcohol bagnardi-2015 zakhari-2006 alcohol-pages gaps-u7
Is one glass good for you? | 13 | C | Explain how the healthy moderate drinker came about, and what’s left of them | HN 7.4; GF biddinger-2022 zhao-2023 stockwell-2024 millwood-2019 gbd-alcohol-2022 alcohol-pages`,
  },
  {
    title: 'Energy in, energy out',
    why: 'The sum always works out. What nobody told you is that both sides move when you push one.',
    lessons: `
Where a day’s energy goes | 13 | U | Split a day into resting, digesting and moving | HN 8.1 8.3 8.5; EX 6.1 11.8
Measure a fire without seeing it | 14 | A | Work out energy from oxygen and carbon dioxide | EX 6.3 1.3; HN 8.3~; GF weir-1949
Water with a label | 13 | U | Explain doubly labelled water, and why it changed the field | HN 8.3; GF westerterp-2017 schoeller-1990 lichtman-1992
Your resting number | 14 | A | Work out your resting energy, and give its error | HN 8.3; EX 11.8 11.10; GF frankenfield-2005
Your whole day | 14 | A | Work out a day’s energy from an activity level and from METs | HN 8.3 8.5; EX 11.8 11.10; GF compendium-2024 fao-energy-2004 levine-1999 westerterp-2004
The budget that pushes back | 14 | C | Weigh the additive and the constrained picture of energy use | GF pontzer-2016 careau-2021 pontzer-2012 flanagan-2024 mcgrosky-2025
Age isn’t what you think | 12 | U | Say how energy use changes over a life | GF pontzer-2021
Hungry, full | 13 | U | Say which signals start and stop a meal, and which watch the stores | HN 8.4; IN 4.5~; GF hall-2022-energy hall-guo-2017 suzuki-2011
Seven thousand seven hundred | 14 | A | Work out a loss with the simple rule, and say why it promises too much | HN 8.3 18.3~; GF hall-2011 hall-2013-rule hall-2008-rule thomas-2013 hall-2018-regain
The scale lies daily | 14 | A | Find the trend in noisy weigh-ins | GF hall-2011 bhutani-2017 turicchi-2020 kreitzman-1992 benn-2016 steinberg-2014 weight-pages; IN 6.2^
What BMI can and can’t tell | 13 | C | Work out a BMI and a waist ratio, and say what each one misses | HN 2.12; NA 9.1; EX 11.11~; GF who-bmi aune-2016 yusuf-2005 ashwell-2016 chukwuonye-2022 weight-pages
What are you made of? | 13 | U | Compare the ways to measure body fat, and their errors | HN 2.12; NA 10.1 10.2 10.3 12.1 12.2^ 12.3^ 12.4 12.5^ 12.6^ 12.7 12.8^ 12.9 12.10~ 12.11~ 12.12 12.13^ 12.14
Why it comes back | 13 | C | Explain why a lost kilo pulls back, and what helps against it | HN 8.6 18.3; GF fothergill-2016 sumithran-2011 hall-2018-regain hall-2022-loser kerns-2017 anderson-2001 wing-2005 donnelly-2009
Which diet wins? | 14 | C | Compare diets by what they have in common and by who stuck to them | HN 18.2 8.6; GF gardner-2018 hall-guo-2017 johnston-2014 ge-2020 dansinger-2005
Pills, pens and surgery | 13 | U | Say what the new drugs do, how much, and what happens afterwards | GF wilding-2021 wilding-2022 jastreboff-2022 aronne-2024 aronne-2025 lincoff-2023 west-2026 carlsson-2020 sjostrom-2013 vetrugno-2025 weight-pages medicine-pages false-pens; HN 8.6~
Work out your own deficit | 14 | A | Make a forecast for four weeks, with a range | HN 8.3; EX 11.8; GF hall-2011 frankenfield-2005 eating-disorders-africa-2026 weight-pages`,
  },
  {
    title: 'Water and salt',
    why: 'Sixty percent of you is water, and it’s kept to within a glass or two. In Lagos heat that’s work.',
    lessons: `
Two seas | 12 | U | Say where the body’s water is, and what keeps it there | HN 3.1 3.2 3.3; EX 9.1~
What pulls water | 13 | A | Foresee which way water moves between two solutions | HN 3.2; IN 13.1
Thirst and kidneys | 13 | U | Explain with a loop how the body notices and corrects a lack of water | HN 3.4 2.8
How much should I drink? | 12 | A | Work out your sweat loss, and check it by weight and colour | HN 3.4 16.6; EX 9.1 11.7; GF yamada-2022 barnes-2019 water-pages
Too little, too much | 13 | C | Tell dehydration from water intoxication, and act on it | HN 3.9; EX 9.1; GF hew-butler-2015 almond-2005 kim-2001 akpede-1997
Sodium | 13 | A | Find the salt in a day, and say where most of it hides | HN 3.5 3.6; IN 13.2; CC 9.2~; GF odili-2020 ojo-2026 christopher-2024 archer-2022
Pressure | 14 | U | Say what the two numbers mean, and how salt raises them | HN 3.9 18.5; IN 13.6; GF esc-bp-2024 gupta-2023 nwankwo-2026 amusa-2025
Salt on trial | 14 | C | Judge the evidence on salt, from blood pressure to deaths | GF he-2013 filippini-2021 forrester-2005 bplttc-2021 neal-2021 yuan-2023 bernabe-ortiz-2020 odonnell-2014 ma-2022; IN 13.6
Potassium and DASH | 13 | A | Plan a day by the DASH pattern with Nigerian food | HN 3.8 18.2; IN 13.4 13.6; GF appel-1997 sacks-2001 juraschek-2017 ma-2022
Chloride and company | 11 | U | Say what chloride and the acid balance have to do with vomiting and hard breathing | HN 3.5 3.7; IN 13.3; EX 9.5
Is the water safe? | 12 | A | Decide which water to drink, and how to treat it | HN 3.10; GF who-water clasen-2015 okagbue-2026 nafdac-check water-pages
Coffee, zobo, energy drinks | 13 | C | Weigh the drinks of a day: caffeine, sugar, water | HN 3.11; GF efsa-caffeine-2015 killer-2014 abdelmonem-2022 ellis-2022 ndu-2011 ezemenahi-2024`,
  },
  {
    title: 'Small but vital',
    why: 'A few thousandths of a gram decide whether you see at night. And most of the pills sold for it do nothing.',
    lessons: `
Thirteen small helpers | 11 | U | Sort vitamins by what they dissolve in, and foresee what that means | HN 9.1; IN 8.1 8.2 8.3; GF lpi-pages nhs-vitamins
Seeing in the dark | 13 | U | Explain night blindness, and say who needs a capsule | HN 9.2; IN 12.6; GF nhs-vitamins lpi-pages nfcms-2024 imdad-2022
The one you make yourself | 14 | C | Say when sun is enough, and what trials of capsules found | HN 9.2; IN 12.1; GF webb-1988 manson-2019 leboff-2022 lpi-pages clemens-1982 nhs-vitamins thacher-1999
E guards, K gives grip | 13 | U | Say what vitamins E and K do, and who has to watch out | HN 9.2; IN 9.2 12.5; GF select-2011 lpi-pages miller-2005 nhs-vitamins
Twelve sailors and a lemon | 13 | U | Explain scurvy, and check the claim about colds | HN 9.3; IN 9.3; GF trohler-2003 levine-1996 lpi-pages nhs-vitamins hemila-2013 nfcms-2024
The B team | 14 | U | Match four B vitamins to the step in the engine they serve | HN 9.3; IN 10.3 10.4 10.5 10.6 10.7 10.8; GF nhs-vitamins adamolekun-1997 nishimune-2000 frank-2022 nfcms-2024 patel-2017 lpi-pages
Folate, B12 and the nerves | 14 | A | Say who’s at risk of a lack, and why one can hide the other | HN 9.3; IN 11.1 11.2 11.3; GF lpi-pages nhs-vitamins mrc-1991 ugwu-2007 nfcms-2024 eyinla-2026
Rust | 14 | C | Explain why a good idea failed in the trials | HN 9.4 9.5; IN 9.1; EX 11.6; GF atbc-1994 caret-1996 nhs-vitamins bjelakovic-2012
Colours in plants | 12 | C | Say what’s known about plant chemicals and what’s advertising | HN 9.6; GF lpi-pages hurrell-1999 erdman-2009 aune-2017-fruit cosmos-2022
A living bone | 14 | U | Explain how bone is rebuilt, and how blood calcium is held | HN 10.1 10.2 2.10; IN 12.2; GF parfitt-1983 lpi-pages nfcms-2024 nhs-vitamins
Bone for life | 14 | A | Plan for strong bones: food, sun, load | HN 18.4~ 10.2; EX 19.8; IN 12.2~; GF lang-2004 kannus-1995 nhs-vitamins liftmor-2018 bolland-2015 bolland-2010
The quiet workers | 12 | U | Say what the quieter minerals do, and where they are | HN 10.3 10.4 10.5 10.6; IN 12.3 13.5; GF garrison-2020 lpi-pages nhs-vitamins nsabimana-2024 mah-2021
Iron | 15 | A | Work out how much iron a meal really gives | HN 11.1 11.2; IN 12.7; GF hurrell-1999 cook-1977 lpi-pages cook-2001 baech-2003 hallberg-1991 fuzi-2017 hurrell-2010 stoffel-2017 nhs-vitamins nfcms-2024
Zinc and copper | 13 | U | Say what a lack of zinc does, and why too much of it steals copper | HN 11.3 11.4; IN 12.8 12.9; GF nations-2008 nault-2024 prasad-2013 nfcms-2024 lpi-pages nhs-vitamins lazzerini-2016
Iodine and selenium | 14 | U | Explain goitre, and why salt was chosen to end it | HN 11.5 11.6; IN 9.4 10.1; GF zimmermann-2008 lpi-pages nhs-vitamins gain-2022 egbuta-2003 nfcms-2024 dillon-1999 rayman-2012 thomson-2008
The rest of the row | 13 | R | Say what fluoride, chromium, manganese and molybdenum are for | HN 11.7 11.8 11.9 11.10 11.11; IN 10.2 12.4; GF lpi-pages walsh-2019 nhs-vitamins fluoridation-2024 ali-2026 efsa-chromium-2014 lee-2026-manganese nations-2008
In the flour, in the salt | 13 | C | Judge a programme that adds nutrients to everybody’s food | HN 18.6~; GF nfcms-2024 keats-2019 lpi-pages gain-2022 eyinla-2026 vosti-2026 nhs-vitamins dong-2017
Do I need a pill? | 14 | C | Decide for one person which supplement makes sense, if any | HN 16.7 9.4; EX 11.6; GF loftfield-2024 nhs-vitamins imdad-2022 lazzerini-2016 lpi-pages uspstf-2022 oconnor-2022`,
  },
  {
    title: 'What happens in the kitchen',
    why: 'Cooking is chemistry you can eat. It makes food safe, digestible and good. And sometimes it does the opposite.',
    lessons: `
Heat changes shape | 12 | U | Explain why an egg sets and can’t be unset | HN 6.3; CC 1.4 7.4 1.9~
Starch swells | 13 | U | Explain what happens to rice, yam and eba as they take up water | CC 1.1 1.2 1.3~ 1.5 1.7^
Brown means flavour | 13 | A | Tell browning by sugar from browning by sugar and protein, and steer both | CC 4.1 4.3; GF maillard-review
Fat in the pan | 12 | U | Say what frying does to the food and to the oil | CC 3.1 3.4; GF choe-min-2007
Mixing what won’t mix | 12 | U | Explain how an emulsion holds: mayonnaise, milk, soup | CC 1.8 7.2~ 6.2~
Salt, sour, sweet, bitter, umami | 12 | A | Balance a dish by its tastes, and cut the salt without losing it | CC 9.1 9.2 9.4~ 9.7^ 9.8; PS 5.5~
Bubbles | 13 | U | Explain what makes bread, puff-puff and akara rise | CC 5.1 5.2 5.3 5.5 5.6 2.8~
Friendly rot | 13 | U | Say what microbes do in ogi, yoghurt, iru and garri | CC 6.5 5.3~; GF fermented-foods-2021
The poison in cassava | 13 | A | Explain how grating, waiting and frying make cassava safe | GF montagnac-2009 fao-cassava
Keep it from going off | 13 | A | Choose a way to preserve a food by what it does to microbes | HN 17.6 17.7
Who’s in the food? | 13 | U | Tell infection from poisoning, and match the germ to the food | HN 17.1 17.2 17.3; GF who-foodsafety
The danger zone | 14 | A | Work out how germs multiply, and set a rule for the pot of rice | HN 17.3 17.9; GF who-five-keys
Mould, metal, pesticide | 13 | C | Weigh the risks you can’t see: aflatoxin, lead, residues | HN 17.3 17.4 10.2~; GF aflatoxin-ng
Farm to pot, and new ways | 12 | C | Judge a new technology by what was tested | HN 17.5 17.8; GF nasem-2016 bt-cowpea`,
  },
  {
    title: 'Made to be eaten',
    why: 'Twenty people, four weeks, two kitchens with the same numbers on the label. On one of them they ate 500 calories more a day.',
    lessons: `
What factories do to food | 12 | U | Say what processing is for, and when it helps | HN 17.7; GF monteiro-2019 fao-nova
The rule and its critics | 13 | C | Apply NOVA to hard cases, and say where it breaks down | GF monteiro-2019 gibney-2017 braesco-2022
The trial: how it was built | 13 | U | Explain how Hall’s trial made the comparison fair | GF hall-2019
The trial: what came out | 14 | A | Read the results, and work out what they mean in kilos | GF hall-2019
Why did they eat more? | 14 | C | Set four explanations against the data | GF hall-2019 fazzino-2023 simpson-2005 forde-2020
It’s been done again | 13 | C | Compare the later trials with the first | GF hamano-2024 dicken-2025
What the big cohorts say | 13 | C | Judge a hazard ratio for ultra-processed food | GF lane-2024 srour-2019
Emulsifiers and other suspects | 12 | C | Say what’s known about additives in people, and what only in mice | GF chassaing-2022; HN 17.7; CC 2.6^
Designed for one more | 13 | U | Name the tricks of recipe, packet and price | GF fazzino-2019; HN 5.8~
A changing plate in West Africa | 13 | U | Describe how diets shift with income and cities | GF oecd-2024 baker-2020; HN 18.7~
Taxes, labels, limits | 13 | C | Compare what governments tried, and what it did | GF ng-ssb-tax taillie-2020 colchero-2017 nafdac-transfat
Your own rule | 13 | C | Write a rule for yourself that survives a week in Lagos | GF monteiro-2019 hall-2019`,
  },
  {
    title: 'Muscle, heart and breath',
    why: 'Run for the bus. Within two minutes, four systems hand over to each other, and you only notice the breath.',
    lessons: `
From nerve to pull | 13 | U | Follow a command from the nerve to the filament | EX 4.4 4.5~ 5.3; HN 2.9 2.5~
Two ropes that slide | 13 | U | Explain the crossbridge cycle, and what each ATP pays for | EX 4.1 4.2~ 4.6 4.7 5.1 5.2 5.4
Slow, fast, and in between | 12 | U | Compare fibre types, and say in which order they’re called | EX 4.4 14.3~
Strong or quick, not both | 14 | A | Use the force-speed curve to find the most power | EX 5.5 5.6 5.7
Three tanks | 14 | A | Say which energy system carries which race | EX 6.4 6.6 11.1; HN 16.4
The first two minutes | 13 | A | Read the oxygen curve at the start of a run, and the debt afterwards | EX 6.7 16.7~
How big is your engine? | 14 | A | Work out an oxygen uptake, and estimate your maximum | EX 6.3 16.1 1.6~; GF cooper-1968
Heart: beats times litres | 13 | A | Work out a heart’s output at rest and at full speed | HN 2.4 2.6~; EX 16.7~; GF ap-19-4
Lungs to spare | 12 | U | Say why the lungs are rarely the limit | EX 7.1 7.2 7.3^ 7.4~ 7.5~ 7.6~ 7.7 7.8^ 7.9~; HN 2.6
The pace you can hold | 14 | A | Find your threshold, and use it to set a pace | EX 16.3 16.4~ 16.5~ 16.7; EX 6.6
Cheap to run | 13 | A | Work out economy, and why a bicycle beats your legs | EX 6.9 16.2 5.7
The fat-burning zone | 13 | C | Say what’s right and what’s wrong about it | HN 16.4; EX 6.8
Why you stop | 13 | U | Tell tiredness in the head from tiredness in the muscle | EX 13.1^ 13.2~ 13.3 13.4 13.5 9.5~ 1.8~
Running a heater in Lagos | 14 | A | Work out the heat of a run, and what sweat must carry off | EX 9.2 9.3 9.4 16.8; HN 3.9~
Women, children, mountains | 12 | U | Say what differs by sex, by age and by height above the sea | EX 16.6 17.1 20.1^`,
  },
  {
    title: 'Training',
    why: 'You don’t get fitter in the gym. You get fitter afterwards, if you gave the body a reason and the means.',
    lessons: `
A reason to change | 12 | U | Explain overload, specificity and loss | EX 14.1; HN 16.1 16.2
How a muscle hears you | 13 | U | Follow a signal from a hard set to a new protein | EX 14.2 14.5~ 4.8
More engines | 13 | U | Say what endurance training changes, from capillaries to mitochondria | EX 14.4 14.3 4.3
Bigger, stronger | 14 | C | Say what makes muscle grow, and what doesn’t matter much | EX 14.5 14.6; GF schoenfeld-2017-volume schoenfeld-2017-load
Write a plan for strength | 14 | A | Build a week of lifting with sets, load and progress | GF schoenfeld-2017-volume grgic-2022 acsm-2009; EX 19.11~
Easy days, hard days | 14 | A | Build a week of running or cycling from easy and hard | GF milanovic-2015 seiler-2010; EX 14.1
Both at once | 12 | C | Say how far strength and endurance get in each other’s way | GF schumann-2022
Rest is part of it | 13 | U | Explain soreness, recovery and overtraining | EX 13.5~ 15.6; GF dupuy-2018
Fuel for training | 14 | A | Plan carbohydrate and protein round a session | EX 11.3 11.5~ 11.12 11.13 16.8; HN 16.5
Drinking on the move | 12 | A | Make your own drink for an hour in the heat | EX 11.7 11.12 9.1; HN 16.6
Creatine, caffeine, and the shelf | 13 | C | Pick out the few supplements that work | EX 11.14; HN 16.7; GF maughan-2018
Eating too little | 12 | U | Recognise low energy availability in women and in men | EX 11.9; HN 16.5; GF ioc-reds-2023
How much is enough for health? | 13 | A | State the guidelines, and work out your own week | EX 19.13 19.14 19.12~; HN 16.3; GF who-pa-2020
What a little does | 14 | C | Read the curve of steps against deaths, and say what it can’t prove | EX 19.2~ 19.3 19.13; GF paluch-2022 arem-2015
More than muscle | 13 | U | Say which diseases movement prevents, and how sure we are | EX 19.4 19.5 19.6 19.7 19.9 19.10; HN 16.3
Does hard training make you ill? | 12 | C | Judge the J-curve of colds and exercise | EX 15.1^ 15.2^ 15.3^ 15.4^ 15.5~ 15.6 15.7~; HN 2.11; GF campbell-turner-2018`,
  },
  {
    title: 'Stress',
    why: 'For a zebra it’s three minutes of terror, and then it’s over, one way or the other. You can keep it going for years, sitting down.',
    lessons: `
What counts as stress | 12 | U | Tell stressor, appraisal and response apart | PS 14.1 14.2
Two alarms | 14 | U | Follow the fast alarm and the slow one from brain to blood | PS 14.1 14.3; HN 2.7~; GF ap-17-6
What cortisol is for | 13 | U | Say what cortisol does over a day, and why that’s useful | GF ap-17-6 sapolsky-2000; PS 14.3
The loop that shuts it off | 13 | U | Explain the feedback of the stress axis, and what wears it out | GF ap-17-6 mcewen-1998
When it won’t stop | 14 | C | Say how lasting stress reaches the heart and the arteries, and how sure we are | PS 14.3; GF kivimaki-2012 mcewen-1998
Stress and colds | 12 | C | Judge an experiment that gave people a cold on purpose | PS 14.3; GF cohen-1991; HN 2.11~
Stress and food | 12 | U | Say why some eat more and others less | GF adam-epel-2007; HN 8.4~
Rank, money and health | 13 | C | Say what the Whitehall studies found, and what they can’t settle | PS 14.2~; GF marmot-1991 sapolsky-2005
Say, sight, outlet, company | 13 | A | Use the four things that make the same stress weigh less | PS 14.4; GF sapolsky-2005
What helps, and how much | 14 | C | Compare breathing, movement, mindfulness and talking by their trials | PS 14.4; EX 19.9; GF goyal-2014 fincham-2023 singh-2023
Myths about cortisol | 12 | C | Check “adrenal fatigue” and other claims against the evidence | GF cadegiani-2016`,
  },
  {
    title: 'Sleep',
    why: 'A bestseller says short sleep will kill you. A reader checked its first chapter, and it didn’t hold up. So what do we know?',
    lessons: `
What sleep is | 12 | U | Say how sleep differs from rest, and how it’s measured | PS 4.1 4.2 4.6^
Two clocks | 14 | U | Explain sleepiness with pressure and rhythm | PS 4.1 4.2; GF borbely-2016
A night in ninety-minute waves | 13 | U | Read a night’s chart, and say what changes towards morning | PS 4.3; GF feinberg-1979
What it’s for | 13 | C | Weigh the theories: saving, repairing, remembering, cleaning | PS 4.2; GF xie-2013 miao-2024 diekelmann-2010
Six hours for two weeks | 14 | A | Read a trial of short sleep, and say why you don’t notice | GF vandongen-2003
Sleep and the fridge | 13 | C | Say what short sleep does to hunger, sugar and loss | GF tasali-2022 spiegel-1999 nedeltcheva-2010
How long should you sleep? | 13 | C | Say why the curve of sleep against deaths can’t give you a number | GF watson-2015 cappuccio-2010; EX 19.1~
Fact-checking a bestseller | 14 | C | Check five claims of Why We Sleep against their sources | GF walker-guzey watson-2015
Coffee, beer, screens | 13 | A | Work out how much caffeine is left at bedtime | HN 3.11~ 7.3~; GF drake-2013 gardiner-2023; PS 4.1~
When sleep won’t come | 13 | A | Use the method that beats pills in the long run | PS 4.4; GF trauer-2015
Snoring, shifts, and the generator next door | 13 | A | Spot sleep apnoea, and arrange a room and a shift | PS 4.4 4.1~; GF okamoto-mizuno-2012 benjafield-2019
Your own two weeks | 12 | A | Keep a sleep diary, and change one thing | PS 4.2~; GF depner-2020`,
  },
  {
    title: 'A whole life',
    why: 'What you need at two, at twenty and at eighty isn’t the same. And the diseases that kill most people start decades earlier.',
    lessons: `
Eating for one and a bit | 13 | A | Say what changes in pregnancy, and what to avoid | HN 13.1 13.2; GF who-anc-2016
The first six months | 13 | U | Say what breast milk does, and what the evidence does and doesn’t show | HN 13.3; GF victora-2016 kramer-2001
A thousand days | 13 | U | Explain stunting, and why the window closes | HN 13.3 13.4; GF victora-2008 ndhs-2023
Children | 12 | A | Plan food and movement for a child at school | HN 14.1 14.2; EX 17.1 19.12~
Teenagers | 12 | U | Say what growth demands, and where the traps are | HN 14.3 14.4; EX 17.1~
When food becomes an enemy | 12 | U | Recognise an eating disorder, and know what to do | HN 18.6
Twenty to sixty | 12 | A | Choose the few habits that count most in middle life | HN 15.1 15.2 15.3 18.1
Old and strong | 14 | A | Plan against the loss of muscle and bone | HN 15.4; EX 19.11 19.8~; GF fiatarone-1990 bauer-2013
The heart | 14 | A | Estimate a risk from its parts, and say which part to move | HN 18.5; EX 19.4~; GF interheart-2004
Sugar disease, Lagos | 13 | C | Read the numbers for diabetes, and what prevents it | HN 18.5; GF dpp-2002 ng-diabetes-2018
Cancer and food | 13 | C | Say which links are firm and which are headlines | HN 18.5; GF wcrf-2018 iarc-2015
Too little and too much, in one house | 13 | U | Describe the double burden, and hunger beside overweight | HN 18.6 18.7; GF ndhs-2023 popkin-2020
Named diets, held to the light | 14 | C | Compare Mediterranean, DASH, vegan, low-carb and fasting | HN 18.2; GF predimed-2018 liu-2022-tre
Long life: what’s known | 14 | C | Sort the claims about longevity by how good their evidence is | GF mandsager-2018 celis-morales-2018 harrison-2009; HN 15.4~
Who can you ask? | 10 | U | Say who’s trained to advise you, and how to tell | HN 18.8 1.6~`,
  },
  {
    title: 'Four weeks on yourself',
    why: 'One person, one change, honest numbers. You’ll learn more about nutrition science than from ten headlines.',
    lessons: `
A trial with one person | 13 | U | Say what an experiment on yourself can show, and what it can’t | IN 1.4~; GF cent-2015
Baseline first | 13 | A | Measure a week before changing anything | NA 3.1~; HN 8.3~; GF hall-2011
The change | 13 | A | Plan meals, protein, lifting and steps for four weeks | GF monteiro-2019 morton-2018 who-pa-2020
The forecast, in writing | 14 | A | Work out the expected loss with its range, before you start | GF hall-2011; EX 11.10~
Keep going when it’s dull | 12 | A | Set up cues, a plan for bad days and a rule for missing data | HN 8.6~; GF gollwitzer-2006
What do the numbers say? | 14 | A | Fit the trend, and compare it with the forecast | GF hall-2011 bhutani-2017
The page you can defend | 13 | C | Write up the result with its limits | IN 1.7~; GF cent-2015`,
  },
]
