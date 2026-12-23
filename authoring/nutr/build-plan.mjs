// Builds ledger.md and the unit list of plan.md from outline.mjs. The books are free to read online, so their contents are listed here.
// Fails if a book section has no lesson and no reason, or if a lesson points at a section or study that isn't listed.
// Usage: node authoring/nutr/build-plan.mjs
import fs from 'node:fs'
import { units, levels as LEVEL } from './outline.mjs'
import { studies } from './studies.mjs'

const errors = []
const books = {
  HN: 'Human Nutrition: 2020 Edition (University of Hawai‘i at Mānoa)',
  EX: 'Open Textbook of Exercise Physiology (MacIntosh, ed.)',
  IN: 'Intermediate Nutrition (Lindshield)',
  NA: 'Principles of Nutritional Assessment, 3rd ed. (Gibson and others)',
  PS: 'Psychology 2e (OpenStax), chapters 4, 5 and 14',
  CC: 'Chemistry of Cooking (Rodriguez-Velazquez)',
}
// chapter: title | section; section; …   (sections are counted from 1)
const contents = {
  HN: `1 Basic Concepts in Nutrition | Introduction; Food Quality; Units of Measure; Lifestyles and Nutrition; Achieving a Healthy Diet; Research and the Scientific Method; Types of Scientific Studies
2 The Human Body | Introduction; Basic Biology, Anatomy, and Physiology; The Digestive System; The Cardiovascular System; Central Nervous System; The Respiratory System; The Endocrine System; The Urinary System; The Muscular System; The Skeletal System; The Immune System; Indicators of Health: BMI, Body Fat Content, and Fat Distribution
3 Water and Electrolytes | Introduction; Overview of Fluid and Electrolyte Balance; Water’s Importance to Vitality; Regulation of Water Balance; Electrolytes Important for Fluid Balance; Sodium; Chloride; Potassium; Consequences of Deficiency or Excess; Water Concerns; Popular Beverage Choices
4 Carbohydrates | Introduction; Digestion and Absorption of Carbohydrates; The Functions of Carbohydrates in the Body; Health Consequences and Benefits of High-Carbohydrate Diets; Carbohydrates and Personal Diet Choices
5 Lipids | Introduction; The Functions of Lipids in the Body; The Role of Lipids in Food; How Lipids Work; Nonessential and Essential Fatty Acids; Digestion and Absorption of Lipids; Tools for Change; Lipids and the Food Industry; Lipids and Disease; A Personal Choice about Lipids
6 Protein | Introduction; Defining Protein; The Role of Proteins in Foods: Cooking and Denaturation; Protein Digestion and Absorption; Protein’s Functions in the Body; Diseases Involving Proteins; Proteins in a Nutshell; Proteins, Diet, and Personal Choices
7 Alcohol | Introduction; Alcohol Metabolism; Health Consequences of Alcohol Abuse; Health Benefits of Moderate Alcohol Intake
8 Energy | Introduction; The Atom; Weight Management; Factors Affecting Energy Intake; Factors Affecting Energy Expenditure; Dietary, Behavioral, and Physical Activity Recommendations for Weight Management
9 Vitamins | Introduction; Fat-Soluble Vitamins; Water-Soluble Vitamins; Antioxidants; The Body’s Offense; Phytochemicals
10 Major Minerals | Introduction; Calcium; Phosphorus; Sulfur; Magnesium; Summary of Major Minerals
11 Trace Minerals | Introduction; Iron; Copper; Zinc; Selenium; Iodine; Chromium; Manganese; Molybdenum; Fluoride; Summary of Trace Minerals
12 Nutrition Applications | Introduction; Understanding Dietary Reference Intakes; Discovering Nutrition Facts; Building Healthy Eating Patterns; MyPlate Planner; Pacific Based Dietary Guidelines; Understanding the Bigger Picture of Dietary Guidelines
13 Lifespan Nutrition From Pregnancy to the Toddler Years | Introduction; Pregnancy; Infancy; Toddler Years
14 Lifespan Nutrition During Childhood and Adolescence | Introduction; Childhood; Adolescence; Late Adolescence
15 Lifespan Nutrition in Adulthood | Introduction; Young Adulthood; Middle Age; Older Adulthood: The Golden Years
16 Performance Nutrition | Introduction; The Essential Elements of Physical Fitness; The Benefits of Physical Activity; Fuel Sources; Sports Nutrition; Water and Electrolyte Needs; Food Supplements and Food Replacements
17 Food Safety | Introduction; The Major Types of Foodborne Illness; The Causes of Food Contamination; Protecting the Public Health; The Food System; Food Preservation; Food Processing; The Effect of New Technologies; Efforts on the Consumer Level: What You Can Do
18 Nutritional Issues | Introduction; Comparing Diets; Calories In Versus Calories Out; Nutrition, Health and Disease; Threats to Health; Undernutrition, Overnutrition, and Malnutrition; Food Insecurity; Careers in Nutrition`,
  EX: `1 To Help You Learn Exercise Physiology | Introduction and glossary; Key concepts: control and regulation; Conventions and units for oxygen uptake; Overview of the chapters; Shapes of relationships, statistics; Normal values; Why study exercise physiology?; Limitations of the research to date; Organizations
2 Historical Perspective on Canadian Exercise Physiology | Whole chapter
3 Neural Control of Movement in Exercise | Whole chapter
4 Skeletal Muscle Structure | Gross structure; Connective tissue; Blood supply; Motor units and fibre types; Sensory receptors; The muscle cells; Subcellular structure; Molecular control, protein synthesis and the proteins of muscle
5 Skeletal Muscle Contraction | Theories of contraction; Energy requiring processes; Excitation-contraction coupling; Crossbridge cycle; Types of contraction; Fundamental contractile properties; Cycling as an example
6 Energy Supply for Exercise | Resting energy requirements; Processes that require energy; Measuring heat and oxygen uptake; Non-aerobic sources and glycolysis; Aerobic sources; Integration and the Cori cycle; Kinetics of oxygen uptake; Substrate use and hormones; Efficiency and economy
7 Pulmonary Function | Anatomy; Breathing patterns; Lung mechanics; Ventilatory muscle energetics; Control of ventilation; Exercise hyperpnea; Gas exchange; Cardio-pulmonary interactions; Elite athletes, diaphragm fatigue, arterial hypoxaemia
8 The Circulatory System | Whole chapter
9 Homeostasis and its Disturbance | Fluid balance and hyponatremia; Heat stress and sweating; Heat injury; Acclimatization; Acid-base balance
10 Measuring Metabolic Rates and Capacities | Whole chapter
11 Nutrition and Energy Balance in Active People | Nutrients and energy systems; Carbohydrates and glycemic index; Carbohydrate requirements; Protein; Fats; Vitamins, minerals and antioxidants; Water; Energy requirements; Female athlete triad; Equations for energy needs; Active lifestyle and obesity; Endurance: before, during, after; Strength and power; Supplements
12 Body Composition | Whole chapter
13 Potentiation and Fatigue | Activity dependent potentiation; Warm-up; What fatigue is; Central fatigue; Peripheral fatigue
14 Molecular Basis of Training Adaptations | Types of training; Signals and gene expression; Fibre-type conversions; Mitochondrial biogenesis; Muscle hypertrophy; Myonuclear domain
15 The Immune System Response to Exercise | The immune system; Barriers and organs; Signaling molecules; Cells; Innate and acquired immunity; Exercise affects the immune system; Acute phase response
16 Physiological Determinants of Athletic Performance | Maximal oxygen uptake; Economy of running; Fractional use of the maximum; Anaerobic capacity; Sprint, endurance and ice hockey; Male and female endurance performance; Response during a 10 km race, pacing; Calculating carbohydrate and heat
17 The Child | Whole chapter
18 Physical Activity and Lifestyle in the Elderly | Whole chapter
19 Health Benefits of Regular Physical Activity | Research design; History; Mortality; Cardiovascular disease; Cancer; Type 2 diabetes; Obesity; Osteoporosis; Mental health; Functional health; Resistance training; Children and youth; Dose and response; Recommendations
20 High Altitude Physiology | Whole chapter`,
  IN: `1 Nutrition Basics | The Basics; Epidemiology; In Vitro and Animal Studies; Human Intervention Studies; Nutrition Research Statistics; Publishing Research; Interpreting Research
2 Macronutrient Structures | Carbohydrates; Protein; Lipids
3 Macronutrient Digestion | Digestion at a Glance; Mouth to the Stomach; Stomach; Small Intestine; Macronutrient Digestion Review; Large Intestine
4 Macronutrient Uptake, Absorption, and Transport | Crypts of Lieberkuhn and Enterocyte Maturation; Uptake Lineup and Cell Membranes; Types of Cell Uptake and Transport; Carbohydrate Uptake, Absorption, Transport and Liver Uptake; Glycemic Response, Insulin and Glucagon; Protein Uptake, Absorption, Transport and Liver Uptake; Lipid Uptake, Absorption and Transport
5 Common Digestive Problems | Peptic Ulcers; Gallstones; Irritable Bowel Syndrome; Inflammatory Bowel Disease; Celiac Disease and Gluten; Diverticulosis and Diverticulitis; Hemorrhoids
6 Macronutrient and Alcohol Metabolism | Metabolism Basics; Carbohydrate Metabolism; Lipid Metabolism Pathways; Protein Metabolism; Alcohol Metabolism
7 Integration of Macronutrient Metabolism | Integration of Macronutrient and Alcohol Metabolic Pathways; Liver Macronutrient and Alcohol Metabolism; Extrahepatic Macronutrient and Alcohol Metabolism; Metabolic Conditions
8 Micronutrients Overview and DRIs | Vitamins; Minerals; Vitamins and Minerals Functional Categories; Dietary Reference Intakes
9 Antioxidant Micronutrients | Antioxidants; Vitamin E; Vitamin C; Selenium
10 Macronutrient Metabolism Micronutrients | Iodine; Manganese; Thiamin; Riboflavin; Niacin; Pantothenic Acid; Vitamin B6; Biotin
11 One-Carbon Metabolism Micronutrients | Folate and Folic Acid; Vitamin B12; B Vitamins, Homocysteine and Cardiovascular Disease
12 Blood, Bones and Teeth Micronutrients | Vitamin D; Calcium; Phosphorus; Fluoride; Vitamin K; Vitamin A; Iron; Zinc; Copper
13 Electrolyte Micronutrients | Electrolytes; Sodium; Chloride; Potassium; Magnesium; Hypertension, Salt-Sensitivity and the DASH Diet`,
  NA: `1 Introduction | Whole chapter
2 Food available for consumption at national and household levels | Whole chapter
3 Food consumption of individuals | Methods; Technical improvements; Selecting an appropriate method
4 Measurement error in dietary assessment | Measurement error in dietary intake data; Sources; Implications; Minimizing it; Summary
5 Nutrient reference values | Development; Harmonization; A review of the sets; U.K.; United States and Canada; Europe; WHO/FAO; Sources of discrepancies; Future directions
6 Evaluation of intakes and diets | Whole chapter
7 Dietary guidelines and quality | Whole chapter
8 Introduction to anthropometry | Whole chapter
9 Body size | Whole chapter
10 Body composition | Anthropometric assessment; Body fat; Fat-free mass
11 Evaluation of anthropometric data | Whole chapter
12 Body composition: laboratory methods | Introduction; Cadavers; Total body potassium; Isotope dilution; Multiple dilution; In vivo activation; Densitometry; Electrical conductivity; Bioelectrical impedance; Computerized tomography; Magnetic resonance; Dual energy X-ray; Ultrasound; Comparison
13 Biomarkers | Whole chapter
14 Single nutrients (chapters 14 to 29) | Whole chapters`,
  PS: `4 States of Consciousness | What Is Consciousness?; Sleep and Why We Sleep; Stages of Sleep; Sleep Problems and Disorders; Substance Use and Abuse; Other States of Consciousness
5 Sensation and Perception | Sensation versus Perception; Waves and Wavelengths; Vision; Hearing; The Other Senses; Gestalt Principles of Perception
14 Stress, Lifestyle, and Health | What Is Stress?; Stressors; Stress and Illness; Regulation of Stress; The Pursuit of Happiness`,
  CC: `1 Thickening and Concentrating Flavors | Viscosity; Thickening Agents; Types of Thickening Agents; Coagulation; Gelatinization; Crystallization; Non-traditional thickeners; Sauces; Low-temperature and sous-vide
2 Flour | Understanding Ingredients; The History of Wheat Flour; Milling of Wheat; Flour Streams and Types; Flour Terms and Treatments; Flour Additives; Whole Grain and Artisan Milling; Flour in Baking; Rye Flour; Other Grains and Flours
3 Fat | Understanding Fats and Oils; Sources of Bakery Fats and Oils; Major Fats and Oils Used in Bakeries; Functions of Fat in Baking
4 Sugar | Sugar Chemistry; Sugar Refining; The Application of Sugar; Agave; Honey; Malt; Maple Syrup; Sugar Substitutes; Glucose/Dextrose
5 Leavening Agents | Introduction; Yeast; The Functions of Yeast; Using Yeast in Baking; Baking Powder; Sodium Bicarbonate; Ammonium Bicarbonate; Water Hardness and pH
6 Dairy Products | Introduction; Milk; Milk Products; Milk in bread baking; Yogurt; Lactose; Cheese
7 Eggs | Eggs Grade; Composition and Nutrition; Egg Products; The Function of Eggs; Storing Eggs
8 Chocolate | From the Cocoa Bean to the Finished Chocolate; Chocolate Produced for the Baking Industry; Couverture; Definitions and Regulations
9 Spices | Elements of Taste; Introduction to Salt; Origins of Salt; Functions of Salt in Baking; Salt in Fermented Doughs; Storing Salt; Introduction to Spices; Seasoning and Flavoring; Herbs; Spices; Flavorings in Baking`,
}
const sections = {}
for (const k in contents) sections[k] = contents[k].split('\n').flatMap((line) => { const [head, list] = line.split(' | '); const ch = head.match(/^\d+/)[0]; return [{ k, ch, sec: 0, title: head.replace(/^\d+ /, ''), lessons: [] }, ...list.split('; ').map((title, i) => ({ k, ch, sec: i + 1, title, lessons: [] }))] })

// ---- Lessons
const lessons = [], used = {}
units.forEach((u, ui) => u.lessons.trim().split('\n').forEach((line, li) => {
  const [title, minutes, level, objective, covers] = line.split('|').map((s) => s.trim())
  const id = `nutr-u${ui + 1}-l${li + 1}`; lessons.push({ id, unit: ui, title, minutes: +minutes, level, objective, covers })
  if (!covers || !LEVEL[level]) errors.push(`${id}: bad line`)
  if (+minutes < 8 || +minutes > 15) errors.push(`${id}: ${minutes} minutes is outside 8-15`)
  let k
  for (const word of (covers ?? '').replace(/;/g, ' ').split(/\s+/)) {
    if (books[word] || word === 'GF') { k = word; continue }
    if (k === 'GF') { if (!studies[word]) errors.push(`${id}: study ${word} isn't listed`); (used[word] ??= []).push(id); continue }
    const mark = /[~^]$/.test(word) ? word.at(-1) : ''; const [ch, sec] = word.replace(/[~^]$/, '').split('.')
    const hit = sections[k]?.find((s) => s.ch === ch && s.sec === +sec)
    if (!hit) { errors.push(`${id}: ${k} ${word} does not exist`); continue }
    hit.lessons.push({ id, mark })
  }
}))
for (const s in studies) if (!used[s]) errors.push(`study ${s} isn't used`)

// ---- Ledger. Sections without a lesson need a reason.
const REST = [
  [(s) => s.k === 'EX' && ['3', '8', '10', '12', '18'].includes(s.ch), 'Announced in the book but not written yet (“in preparation”). The subject is covered from other sources: unit 8 for measuring energy use and body composition, unit 13 for nerve and heart, unit 17 for age'],
  [(s) => s.k === 'EX' && s.ch === '2', 'History of the field in one country; in the reading guide only'],
  [(s) => s.k === 'EX' && s.ch === '1', 'How to use the book; in the reading guide only'],
  [(s) => s.k === 'NA' && ['1', '2', '6', '7', '8', '11', '13', '14'].includes(s.ch), 'For people who assess whole populations or work in a laboratory; named as the place to look things up'],
  [(s) => s.k === 'PS', 'Belongs to other subjects (perception, happiness); the parts on happiness come back in Motivation & Happiness'],
  [(s) => s.k === 'CC', 'Trade knowledge for bakers and confectioners; in the reading guide as background'],
]
const depth = (s) => !s.lessons.length ? '' : s.lessons.some((x) => x.mark === '') ? 'full' : s.lessons.some((x) => x.mark === '~') ? 'short' : 'overview'
const count = { full: 0, short: 0, overview: 0, guide: 0 }
const md = ['# Food Science, Nutrition & Lifestyle: coverage ledger', '', 'Generated by `build-plan.mjs` from `outline.mjs`. **Full**: taught and practised. **Short**: the idea is taught, not every detail. **Overview**: one lesson says what it is. **Guide**: no lesson, for the reason given.', '']
for (const k in sections) {
  md.push(`## ${books[k]}`, '', '| Section | Title | Depth | Lessons, or why not |', '|---|---|---|---|')
  for (const s of sections[k]) {
    if (!s.sec) { md.push(`| **${s.ch}** | **${s.title}** | | |`); continue }
    const d = depth(s); let where = [...new Set(s.lessons.map((x) => x.id.replace('nutr-', '')))].join(', ')
    if (d) count[d]++
    else { const r = REST.find(([ok]) => ok(s)); if (r) { where = r[1]; count.guide++ } else errors.push(`No lesson for ${k} ${s.ch}.${s.sec} ${s.title}`) }
    md.push(`| ${s.ch}.${s.sec} | ${s.title} | ${d || 'guide'} | ${where} |`)
  }
  md.push('')
}
md.push('## Studies and official documents', '', 'Planned with the outline. Each one is opened and read before a lesson uses it; one that can’t be read, or doesn’t say what was expected, is replaced, and the unit’s report says so.', '', '| Key | What it is | Lessons |', '|---|---|---|', ...Object.entries(studies).map(([s, t]) => `| ${s} | ${t} | ${(used[s] ?? []).map((x) => x.replace('nutr-', '')).join(', ')} |`), '')
fs.writeFileSync('authoring/nutr/ledger.md', md.join('\n'))

// ---- The units in plan.md
const out = []
units.forEach((u, i) => {
  const ls = lessons.filter((l) => l.unit === i)
  out.push(`#### Unit ${i + 1}: ${u.title}`, '', `${u.why} ${ls.length} lessons, ${ls.reduce((n, l) => n + l.minutes, 0)} minutes.`, '', '| Lesson | Min | Objective | Level | Sources |', '|---|---|---|---|---|', ...ls.map((l, j) => `| ${j + 1}. ${l.title} | ${l.minutes} | ${l.objective} | ${LEVEL[l.level]} | ${l.covers} |`), '')
})
const plan = 'authoring/nutr/plan.md'; const a = '<!-- outline:start -->', b = '<!-- outline:end -->'
if (fs.existsSync(plan)) { const t = fs.readFileSync(plan, 'utf8'); fs.writeFileSync(plan, t.slice(0, t.indexOf(a) + a.length) + '\n\n' + out.join('\n') + '\n' + t.slice(t.indexOf(b))) }
const by = {}; lessons.forEach((l) => (by[l.level] = (by[l.level] ?? 0) + 1))
console.log(JSON.stringify({ units: units.length, lessons: lessons.length, minutes: lessons.reduce((n, l) => n + l.minutes, 0), levels: by, count, studies: Object.keys(studies).length }))
if (errors.length) { console.log(errors.join('\n')); process.exit(1) }
console.log('Every section has a lesson or a reason.')
