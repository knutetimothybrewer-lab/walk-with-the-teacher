/* Mission 1 — Inside the Numbers (12 points)
 * Matches Unit 1 Day 2 (Inside the Numbers) and Day 4 (Exercise: Why It Works).
 * 10 classification items (1 pt, 2 attempts, 2 equivalent variants) + 1 habit-to-number item (2 pts, 3 attempts, 3 variants).
 * Sources: Unit 1 Day 2 deck (what each number measures, habit table based on AHA Life's Essential 8 and CDC) and Day 4 deck
 * (resting heart rate drop, Whelton 2002 blood pressure meta-analysis, muscles as sugar sponges).
 */
(function (root) {
  'use strict';
  var W = root.WWQ, P = W.P, V = W.V;

  // Sort bins for this mission (the board shows these instead of the five wellness dimensions). cls reuses the dimension colors.
  var BINS = [
    { id: 'bp', n: 'Blood pressure', ico: 'heart', cls: 'phys' },
    { id: 'hr', n: 'Resting heart rate', ico: 'pulse', cls: 'ment' },
    { id: 'sug', n: 'Blood sugar', ico: 'drop', cls: 'emo' },
    { id: 'chol', n: 'Cholesterol', ico: 'chart', cls: 'soc' },
    { id: 'sleep', n: 'Sleep', ico: 'moon', cls: 'env' }
  ];
  var BY = {}; BINS.forEach(function (b) { BY[b.id] = b; });
  W.SORT = {
    bins: BINS, by: BY, noun: 'number',
    callout: 'Pick the health number this situation is MOSTLY about: what is being measured, or what is changing inside the body.',
    whyHead: 'Why it matters what each number measures',
    overlapIntro: 'Pick a habit, then open the five number “lenses” to see how one everyday habit can move several numbers at once. There are no points here; it just helps with the next question.',
    overlapDone: 'Overlap Lab complete. One habit can move several numbers, which is why small daily choices matter so much.'
  };

  function opts(key) { return BINS.map(function (d) { return [d.id, d.n, d.id === key ? 1 : 0]; }); }
  function card(id, text, key, hint) {
    return V(id, text, [P('dom', 'Which number is this mostly about?', 'radio', opts(key), { fixed: true, hint: hint })], { key: key });
  }

  // [id, demand, cardA, cardB, bin, hint]
  var CARDS = [
    ['m1.c01', 'F', 'A cuff squeezes Ana’s arm and reports two numbers, like 118 over 76.', 'The nurse explains that the top number is the push while the heart squeezes and the bottom number is the push between beats.', 'bp', 'Two numbers in mmHg, the squeeze and the rest between beats, describe the push of blood on artery walls.'],
    ['m1.c02', 'F', 'Kai sits still for 5 minutes, counts his pulse for 30 seconds and doubles it: 68 beats a minute.', 'Before getting out of bed, Zoe counts her heartbeats for one full minute.', 'hr', 'Counting beats per minute while calm and still measures how hard the pump works at rest.'],
    ['m1.c03', 'F', 'After an overnight fast, a finger-stick test checks how much glucose is in Jada’s blood.', 'A blood test taken after not eating for 8 hours reports glucose in mg/dL.', 'sug', 'Glucose is sugar. Fasting tests show how well the body keeps it in range.'],
    ['m1.c04', 'F', 'A blood test reports Ben’s LDL and HDL.', 'Nia’s lab report shows the “lousy” and “helpful” fats carried in her blood.', 'chol', 'LDL and HDL are the two kinds of cholesterol carriers in the blood.'],
    ['m1.c05', 'F', 'Lena’s tracker shows she got about 6 hours a night this school week.', 'Theo writes down when he fell asleep and when he woke up each night for a week.', 'sleep', 'Hours per night, most nights, is the number being tracked.'],
    ['m1.c06', 'A', 'Plaque has made Leo’s arteries narrower and stiffer, so his heart has to push harder.', 'Mia’s doctor says the salt in her packaged snacks makes her body hold extra water, which raises the push on her artery walls.', 'bp', 'A narrower, stiffer pipe or extra fluid inside it changes the push on the artery walls.'],
    ['m1.c07', 'A', 'After 8 weeks of running, Dev’s stronger heart pushes more blood per beat, so it needs fewer beats when he is still.', 'Sam had two energy drinks and slept 5 hours. His calm, seated beats per minute are higher than usual.', 'hr', 'Fitness lowers it; caffeine, short sleep and stress push it up. Ask which number counts beats at rest.'],
    ['m1.c08', 'A', 'Insulin unlocks Omar’s cells so glucose can move out of his blood and into his cells.', 'A 5-minute walk after lunch helps Ari’s working muscles pull glucose out of his blood.', 'sug', 'Insulin and working muscles both move glucose out of the blood.'],
    ['m1.c09', 'A', 'Extra LDL slips into the lining of an artery and starts to build a fatty plaque.', 'HDL carries extra cholesterol away from the arteries and back to the liver.', 'chol', 'LDL drops cholesterol off in artery walls; HDL carries it back to the liver.'],
    ['m1.c10', 'A', 'Cam aims for 8 to 10 hours a night because his body repairs itself and his memory builds while he rests.', 'Dana puts her phone on the kitchen charger at 10 p.m. so she gets more hours of rest each night.', 'sleep', 'Teens need 8 to 10 hours a night. Ask which number the habit is protecting.']
  ];
  CARDS.forEach(function (c) {
    W.defItem({
      id: c[0], m: 1, st: '1.1', pts: 1, cls: 'short', d: c[1], topic: 'What each health number measures', src: 'Unit 1 Day 2 deck (Inside the Numbers) + Day 4 deck',
      kind: 'sort', hint: c[5],
      why: 'Every number describes one part of the same system: the push (blood pressure), the pace (resting heart rate), what is in the blood (cholesterol and blood sugar), and the rest that keeps it all running (sleep). Knowing what a number measures tells you which habits can move it.',
      variants: [card(c[0] + '.a', c[2], c[4], c[5]), card(c[0] + '.b', c[3], c[4], c[5])]
    });
  });

  /* ---------- Habit to number (2 pts, 3 attempts) ---------- */
  function ripple(id, scene, conns, mechs) {
    return V(id, scene, [
      P('conn', 'Part 1 · Pick a number this habit is likely to change', 'radio', conns, { hint: 'Use the habit table from Day 2: which numbers does this habit really move?' }),
      P('mech', 'Part 2 · Pick the explanation for the number you chose', 'radio', mechs, { dep: 'conn', matrix: { a: { m1: 1 }, b: { m2: 1 }, c: { m3: 1 } }, hint: 'The explanation has to match the number you chose in Part 1. A true statement about a different number does not support it.' })
    ], {});
  }
  W.defItem({
    id: 'm1.ripple', m: 1, st: '1.3', pts: 2, cls: 'complex', d: 'A', topic: 'How habits move the numbers (mechanism)', src: 'Unit 1 Day 2 habit table + Day 4 deck (what changes inside)',
    kind: 'form', hint: 'Pick a number the habit really moves, then the body change that explains it.',
    why: 'Habits move numbers through real body changes. A strong answer names a number the habit actually affects and the mechanism behind it. Several numbers can be right; the explanation must fit the one you chose.',
    variants: [
      ripple('m1.ripple.a', 'Jordan (fictional) starts a 25-minute brisk walk every day and keeps it up for 8 weeks.',
        [['a', 'Resting heart rate goes down', 1], ['b', 'Blood pressure goes down a few points', 1], ['c', 'Blood sugar stays in range more easily', 1], ['d', 'Body temperature rises for good', 0], ['e', 'None: walking only changes the leg muscles you use while you walk', 0]],
        [['m1', 'A stronger heart pushes more blood per beat, so it needs fewer beats at rest.', 0], ['m2', 'Regular aerobic exercise lowers the push on artery walls (about 4 points on the top number, on average).', 0], ['m3', 'Working muscles pull sugar out of the blood, and insulin works better into the next day.', 0], ['m4', 'Sweat carries extra cholesterol out of the body through the skin, so the more you sweat on a walk, the lower it goes.', 0], ['m5', 'Steps only count once you pass 10,000 in a day.', 0]]),
      ripple('m1.ripple.b', 'Maya (fictional) drinks two large sodas every day and sits for most of the afternoon and evening.',
        [['a', 'Blood sugar climbs higher after meals', 1], ['b', 'Cholesterol moves the wrong way', 1], ['c', 'Blood pressure creeps up', 1], ['d', 'Her height changes', 0], ['e', 'None: what you drink only affects your teeth, not the numbers inside your body', 0]],
        [['m1', 'Quick sugar floods the blood, and sitting muscles pull in less of it, so insulin has to work harder.', 0], ['m2', 'Sugar the body cannot use right away is turned into fat that travels in the blood.', 0], ['m3', 'Long sitting and sugary drinks both strain the blood vessels, so the push on artery walls rises over time.', 0], ['m4', 'Soda bubbles make the heart beat slower.', 0], ['m5', 'Sitting has no effect at all on any number, as long as you exercise hard once a week on the weekend.', 0]]),
      ripple('m1.ripple.c', 'Dev (fictional) vapes and sleeps about 5 hours on most school nights.',
        [['a', 'Resting heart rate goes up', 1], ['b', 'Blood pressure goes up', 1], ['c', 'Blood sugar control gets worse', 1], ['d', 'Eye color changes', 0], ['e', 'None: vaping and short sleep only affect mood and energy, not any body numbers', 0]],
        [['m1', 'Nicotine and short sleep both speed up the heart, even when he is sitting still.', 0], ['m2', 'Nicotine squeezes blood vessels narrower, so the push on artery walls rises.', 0], ['m3', 'Short sleep makes insulin work less well, so sugar stays in the blood longer.', 0], ['m4', 'The vapor cleans plaque out of the arteries, so the heart can relax and beat much more slowly.', 0], ['m5', 'Sleep only matters for grades.', 0]])
    ]
  });

  /* ---------- Habit chain (required checkpoint, no points; full form only) ---------- */
  function chain(id, ctx, first, second, keep) {
    return V(id, ctx, [
      P('first', 'Step 1 · Pick a number this change moves', 'radio', first, { hint: 'The number must really be affected by this change.' }),
      P('second', 'Step 2 · Pick what follows from Step 1', 'radio', second, { dep: 'first', matrix: { a: { m1: 1 }, b: { m2: 1 }, c: { m3: 1 } }, hint: 'The next link has to grow out of the number you chose in Step 1.' }),
      P('keep', 'Step 3 · Which small action best keeps the change going?', 'radio', keep, { hint: 'Pick a small, realistic action with a time or place attached.' })
    ]);
  }
  W.defCheck({
    id: 'ck.m1.chain', m: 1, st: '1.4', topic: 'Follow a habit two links deep', src: 'Unit 1 Day 2 and Day 4 decks', kind: 'form',
    hint: 'Start from the habit. Ask which number changes, then what that change leads to.',
    why: 'A habit changes a number, and that number change leads to something you can feel or that matters later. A small, planned action keeps the chain going.',
    variants: [
      chain('ck.m1.chain.a', '**Priya** (fictional) starts taking a 5-minute walk after every 30 minutes of homework. Follow the change one link at a time.',
        [['a', 'Blood sugar spikes after meals get smaller', 1], ['b', 'Blood pressure dips a little', 1], ['c', 'She sleeps better at night', 1], ['d', 'Her cholesterol drops to zero', 0], ['e', 'None: short walks do nothing', 0]],
        [['m1', 'Steadier blood sugar means steadier energy, so she stays focused longer.', 0], ['m2', 'Less push on her artery walls, day after day, protects her blood vessels.', 0], ['m3', 'Better sleep lowers her resting heart rate and helps memory.', 0], ['m4', 'She can stop sleeping as much.', 0], ['m5', 'Nothing else can follow.', 0]],
        [['k1', 'Set a 30-minute timer during homework and walk one lap of the house each time it rings.', 1], ['k2', 'Walk only when she feels like it.', 0], ['k3', 'Wait until summer to start.', 0], ['k4', 'Do one long walk a month instead.', 0]]),
      chain('ck.m1.chain.b', '**Marcus** (fictional) starts walking the 15 minutes to school each morning instead of getting a ride. Follow the change one link at a time.',
        [['a', 'His resting heart rate slowly drops', 1], ['b', 'His blood pressure stays healthier', 1], ['c', 'His blood sugar stays in range more easily', 1], ['d', 'He grows taller', 0], ['e', 'None: walking to school does not count', 0]],
        [['m1', 'A stronger heart does the same work with fewer beats, so everyday activity feels easier.', 0], ['m2', 'Flexible arteries mean less strain on the heart over the years.', 0], ['m3', 'Muscles that move every day use sugar better, which lowers type 2 diabetes risk.', 0], ['m4', 'He can skip sleep now.', 0], ['m5', 'Nothing else can follow.', 0]],
        [['k1', 'Pick a leave-by time, walk with a neighbor, and plan the bus as a rainy-day backup.', 1], ['k2', 'Stop walking so nothing changes.', 0], ['k3', 'Walk only when it is sunny and skip any plan.', 0], ['k4', 'Leave five minutes before the bell and sprint.', 0]])
    ]
  });

  /* ---------- Unscored overlap exploration (required activity, no points) ---------- */
  W.defActivity({ id: 'overlap', m: 1, title: 'Overlap Lab exploration (unscored)' });
  W.OVERLAP = [
    { id: 'walk', card: 'A brisk 30-minute walk most days', main: 'hr', lenses: {
      bp: 'Arteries stay flexible, and the top number drops a few points over weeks.', hr: 'The heart gets stronger, so resting beats per minute drop.', sug: 'Working muscles pull sugar out of the blood.', chol: 'Regular movement helps raise HDL, the helpful kind.', sleep: 'Active days often lead to deeper sleep.' } },
    { id: 'soda', card: 'Swapping a daily soda for water', main: 'sug', lenses: {
      bp: 'Fewer sugary drinks is linked with healthier blood pressure.', hr: 'Little direct effect on resting heart rate.', sug: 'No quick sugar flood after drinking it.', chol: 'Less extra sugar turned into fat in the blood.', sleep: 'No caffeine from cola late in the day.' } },
    { id: 'sleep', card: 'Getting 8 to 10 hours of sleep on school nights', main: 'sleep', lenses: {
      bp: 'Short sleep pushes blood pressure up; enough sleep helps keep it in range.', hr: 'Rested bodies have a calmer resting heart rate.', sug: 'Insulin works better after a full night of sleep.', chol: 'Little direct effect, but rested people make healthier food and movement choices.', sleep: 'The number itself: 8 to 10 hours for teens.' } }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
