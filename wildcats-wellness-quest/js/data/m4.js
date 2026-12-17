/* Mission 4 — Claim Check Lab (18 points). Cases 1-3 match Unit 1 Days 3-4 (steps, fat-burner pills, workout intensity); cases 4-5 are full-form only.
 * 5 case types x (rating 1 + evidence 2) = 15, + 3-point checklist application.
 * EVERY post, account, product and study excerpt here is FICTIONAL and labeled as such in the interface.
 * Real guidance is cited separately (NCCIH, NLM MedlinePlus "Evaluating Internet Health Information").
 * Source: Wildcats_Health_Media_Literacy deck + curriculum spec (Health media literacy). Prevalence percentages from the deck are intentionally not used.
 * Ratings: Credible / Questionable / Not Credible. Adjacent ratings earn half credit; evidence credit depends on the rating chosen.
 * Each case type has a Credible, a Questionable and a Not Credible variant across its three versions (primary: NC, Q, C, NC, Q).
 */
(function (root) {
  'use strict';
  var W = root.WWQ, P = W.P, V = W.V;
  var RATE = ['cred', 'ques', 'notc'], RNAME = { cred: 'Credible', ques: 'Questionable', notc: 'Not Credible' };

  function ratingOpts(key) {
    var ki = RATE.indexOf(key);
    return RATE.map(function (r, i) { return [r, RNAME[r], Math.abs(i - ki) === 0 ? 1 : Math.abs(i - ki) === 1 ? 0.5 : 0]; });
  }
  // evidence = [[id,text,level]] level: 2 strong, 1 medium (true but not decisive), 0 weak/irrelevant
  function evMatrix(key, ev) {
    var m = {}, ki = RATE.indexOf(key);
    RATE.forEach(function (r, i) {
      var d = Math.abs(i - ki); m[r] = {};
      ev.forEach(function (e) {
        var base = e[2] === 2 ? 1 : e[2] === 1 ? 0.5 : 0;
        m[r][e[0]] = d === 0 ? base : d === 1 ? Math.min(base, 0.5) : 0;
      });
    });
    return m;
  }
  function post(id, key, p, ev) {
    return V(id, '', [
      P('rating', 'Credibility rating', 'radio', ratingOpts(key), { fixed: true, hint: 'Weigh all four tabs: who, what evidence, why posted, and whether independent sources agree.' }),
      P('evid', 'Pick the 2 pieces of evidence that most strongly support YOUR rating', 'multi', ev.map(function (e) { return [e[0], e[1], 0]; }), { pick: 2, w: 2, dep: 'rating', matrix: evMatrix(key, ev),
        hint: 'Strong evidence is specific and checkable. Confidence, polish, popularity and a sales motive alone do not decide credibility.' })
    ], { vis: { type: 'post', post: p }, key: key });
  }
  function PO(platform, handle, text, author, evidence, purpose, indep, art) {
    return { platform: platform, handle: handle, text: text, tabs: { author: author, evidence: evidence, purpose: purpose, indep: indep }, art: art || 'photo' };
  }
  var CASEHINT = 'Use all four tabs. A sales motive deserves scrutiny but does not alone prove a claim false; credentials also need evidence; copies of one post are not independent verification.';
  function defCase(id, type, topic, variants) {
    W.defItem({ id: id, m: 4, st: '4.' + id.slice(-1), pts: 3, cls: 'complex', d: 'A', topic: topic, src: 'Wildcats_Health_Media_Literacy deck + NCCIH / NLM MedlinePlus evaluation frameworks', kind: 'form', hint: CASEHINT,
      why: 'Credibility comes from checkable evidence: who is behind the claim, what research actually supports it, why it was posted, and whether INDEPENDENT sources agree. Polish, popularity, confident delivery and a sales motive alone do not decide it.', variants: variants, caseType: type });
  }

  /* ---------- Case 1: step-count claim (Unit 1 Day 3) ---------- */
  defCase('m4.c1', 'step-count claim', 'Claim check: step-count claim', [
    post('m4.c1.a', 'notc', PO('Fictional feed', '@StepQueenFit', '“Under 10,000 steps = a WASTED day! My SmartStep band is the ONLY way to hit it. Doctors agree! Code STEP50, ends tonight.”',
      'Account opened last month. No name or credentials.', 'No study named; “doctors agree” with no names or links.', 'Sells a $79 band with a code and a countdown.',
      'Fictional public health library: the 10,000 goal came from a 1960s pedometer ad, and benefits start far below it.', 'avatar'),
      [['a', 'Calls a day “wasted” under 10,000, but benefits start far below.', 2], ['b', '“Doctors agree,” yet no doctors or studies are named at all.', 2], ['c', 'An independent source says 10,000 came from a 1960s ad.', 2], ['d', 'Sells a band with a code and a countdown timer.', 1], ['e', 'The post has more than 80,000 likes and shares.', 0], ['f', 'The video is upbeat and the music is catchy.', 0]]),
    post('m4.c1.b', 'ques', PO('Fictional feed', '@walkwithjay', '“Walking 12,000 steps a day dropped my resting heart rate from 78 to 64! A small study agrees. #ad StrideShoes”',
      'Jay (fictional) says he is a personal trainer; no certification listed.', 'His own tracker screenshots, plus a fictional study of 30 adults for 6 weeks.', 'Sponsored by a shoe brand (disclosed) with a promo code.',
      'Larger reviews agree that more walking can lower resting heart rate, but not that everyone gets his exact numbers.', 'avatar'),
      [['a', 'One person’s tracker data is a story, not a controlled study.', 2], ['b', 'The study is small and short: 30 adults for only 6 weeks.', 2], ['c', 'Bigger reviews back the idea but not his exact numbers.', 2], ['d', 'A shoe brand sponsors the post (disclosed, still a motive).', 1], ['e', 'He calls himself a trainer but lists no certification.', 1], ['f', 'His photos make him look very athletic.', 0]]),
    post('m4.c1.c', 'cred', PO('Fictional health department page', '@RiversideHealthDept', '“Good news: you don’t need 10,000. A 2025 review of 57 studies linked about 7,000 steps a day to a 47% lower risk of early death than 2,000. Teens: aim for 60 active minutes a day.”',
      'Fictional county health department; a named epidemiologist wrote it.', 'Links the real review (Lancet Public Health, 2025) and notes it studied adults.', 'Public education; nothing is sold.',
      'University summaries and the CDC teen guideline say the same things.', 'avatar'),
      [['a', 'Links the original review and states its limits (adults).', 2], ['b', 'Independent sources and the CDC say the same thing.', 2], ['c', 'Nothing is sold; the purpose is public education.', 2], ['d', 'A named expert wrote it (still worth checking).', 1], ['e', 'It has an official-looking logo at the top.', 0], ['f', 'The numbers in it are big and easy to remember.', 0]])
  ]);

  /* ---------- Case 2: fat-burner supplement ad (Unit 1 Day 4 myth check) ---------- */
  defCase('m4.c2', 'fat-burner ad', 'Claim check: fat-burner supplement ad', [
    post('m4.c2.a', 'ques', PO('Fictional ad', 'ThermoLean (ad)', '“ThermoLean capsules: our green tea extract may slightly raise the calories you burn. Try it for 30 days. AD”',
      'Brand account for a fictional supplement company; labeled “AD.”', 'Fictional 8-week study, 40 adults, tested a higher dose than the capsules contain; tiny effect.', 'Sells capsules with a subscription discount.',
      'A fictional university review calls the effect small and says it is no substitute for movement.', 'bottle'),
      [['a', 'The study used a higher dose than the capsules contain.', 2], ['b', 'An independent review says the effect is small at best.', 2], ['c', 'The study’s result was tiny, even at the higher dose.', 2], ['d', 'It is a labeled ad with careful wording (“may”).', 1], ['e', 'The company sells capsules (a motive to scrutinize).', 1], ['f', 'The product has hundreds of five-star reviews.', 0]]),
    post('m4.c2.b', 'notc', PO('Fictional ad', 'MeltAway Pills', '“MeltAway melts BELLY fat while you sleep! No exercise needed. ZERO side effects! Buy 2 get 1 free: ends in 10 minutes!”',
      'Seller page; no address, staff or credentials.', 'Only near-identical five-star reviews; no research.', 'A 10-minute deadline to rush a purchase.',
      'A fictional consumer-safety site lists it as “unverified.” The FDA has found hidden drugs in some weight-loss supplements.', 'bottle'),
      [['a', 'Claims to melt fat from one spot, which no pill can do.', 2], ['b', 'Only similar-sounding reviews and no research at all.', 2], ['c', 'Pressures buyers with a 10-minute deadline.', 2], ['d', 'The seller lists no address, staff or credentials.', 1], ['e', 'The bottle and the label are bright and colorful.', 0], ['f', 'Thousands of people clicked on the ad today.', 0]]),
    post('m4.c2.c', 'cred', PO('Fictional pharmacy page', 'Hillcrest Pharmacy', '“No pill melts fat from one spot. Thinking about a weight-loss supplement? Talk with a pharmacist first: the FDA has found hidden drugs in some.”',
      'A fictional pharmacy chain; a licensed pharmacist’s name and license number are listed.', 'Links an FDA warning page and a public health article on spot reduction.', 'The pharmacy sells supplements but tells readers to ask first.',
      'The FDA page and a university clinic site give the same advice.', 'bottle'),
      [['a', 'Links the FDA warning; the claim is modest and checkable.', 2], ['b', 'Tells readers to ask a pharmacist before buying anything.', 2], ['c', 'Independent sources give the same advice.', 2], ['d', 'The pharmacy sells supplements, so keep that in mind.', 1], ['e', 'The logo looks official and the page is clean.', 0], ['f', 'The post has been shared many times.', 0]])
  ]);

  /* ---------- Case 3: workout-intensity claim (Unit 1 Day 4 zones and talk test) ---------- */
  defCase('m4.c3', 'workout claim', 'Claim check: workout intensity claim', [
    post('m4.c3.a', 'cred', PO('Fictional feed', '@CoachDani', '“Brisk walking counts! If you can talk but not sing, you’re in the moderate zone. Teens need 60 active minutes a day, says the CDC. Link below.”',
      'Coach Dani (fictional): certified athletic trainer; certification number can be verified.', 'Links the CDC activity guidelines and explains the talk test accurately.', 'Free education; no products or codes.',
      'The CDC and the American Heart Association describe the talk test the same way.', 'avatar'),
      [['a', 'Links the CDC guidelines and summarizes them correctly.', 2], ['b', 'Independent sources describe the talk test the same way.', 2], ['c', 'Nothing is sold; the purpose is education.', 2], ['d', 'The certification can be verified.', 1], ['e', 'The tone is friendly and fun to watch.', 0], ['f', 'The account has many followers.', 0]]),
    post('m4.c3.b', 'ques', PO('Fictional feed', '@TeenFitTyler', '“1,000 crunches a day flattened my stomach in 3 weeks! I also started running and quit soda. #sponsored by AbRoller”',
      'Tyler (fictional): teen creator, 200,000 followers, no fitness training.', 'One personal story; he changed three habits at once, so the crunches’ effect can’t be separated.', 'Sponsored by an ab-roller brand (disclosed); promo code.',
      'Crunches do build stomach muscle, but independent sources say you can’t pick where fat comes off.', 'avatar'),
      [['a', 'He changed three habits at once, so crunches can’t get the credit.', 2], ['b', 'Independent sources say there is no spot reduction.', 2], ['c', 'One personal story, not research.', 2], ['d', 'Sponsorship is disclosed: honest, but still a motive.', 1], ['e', 'Crunches really do build stomach muscle.', 1], ['f', 'He has 200,000 followers.', 0]]),
    post('m4.c3.c', 'notc', PO('Fictional feed', '@NoPainNoGainNate', '“If you can still TALK, you’re wasting your workout. Go all-out every single day or don’t bother. Walking is useless. Coaches hide this!”',
      'Anonymous; bio says “I train hard.”', '“Science proves it,” but no study is named.', 'Sells a $49 “max effort” program.',
      'The CDC counts moderate activity like brisk walking, and health groups warn that all-out training every day raises injury risk.', 'avatar'),
      [['a', 'Calls walking useless, but the CDC counts moderate activity.', 2], ['b', '“Science proves it,” but no study is named.', 2], ['c', 'Independent sources disagree and warn about injury risk.', 2], ['d', 'Sells a $49 program.', 1], ['e', 'The video is short and catchy.', 0], ['f', 'It has many views.', 0]])
  ]);

  /* ---------- Case 4: manipulated before/after photo ---------- */
  defCase('m4.c4', 'before/after photo', 'Media literacy: manipulated before/after photo', [
    post('m4.c4.a', 'notc', PO('Fictional feed', '@ShredPowderPro', '“30-day transformation! Same person, same body, only my Shred Powder.”',
      'Sells fitness products; no credentials.', 'Photos differ in lighting, angle, clothes and background. The “before” is on a stock-photo site. Tiny print: “results not typical.”', 'Sells powder with a code.',
      'No trial or test supports it; only the stock-photo match is found.', 'beforeafter'),
      [['a', 'Photos differ in lighting, angle and pose, so they aren’t comparable.', 2], ['b', 'The “before” photo is on a stock-photo site.', 2], ['c', 'No independent trial or test supports it.', 2], ['d', 'Sells powder with a code (a motive).', 1], ['e', 'The “after” photo looks impressive.', 0], ['f', 'Lots of comments.', 0]]),
    post('m4.c4.b', 'ques', PO('Fictional clinic page', '@RiverbendPT', '“Meet Chris, 8 weeks into physical therapy. Shared with consent. Results vary.”',
      'Fictional physical therapy clinic; licensed therapists listed.', 'Same lighting, angle and clothes; consent given; but only one patient shown.', 'Promotes its services but says “results vary.”',
      'Matches general guidance, but gives no data on other patients.', 'beforeafter'),
      [['a', 'One patient says little about how likely results are for others.', 2], ['b', 'No data on other patients to check how common this is.', 2], ['c', 'The clinic promotes its own services.', 1], ['d', 'Consistent photos and consent are a good sign.', 1], ['e', '“Results vary” shows honest framing.', 1], ['f', 'The patient looks happy.', 0]]),
    post('m4.c4.c', 'cred', PO('Fictional university page', '@RiversideUniPosture', '“Posture study: same camera, distance and lighting for 60 participants. Averages and limits shown.”',
      'Fictional university lab; researchers and contacts listed.', 'Fixed photo protocol; measured results for all 60 shown as averages with limits.', 'Study summary; no product sold.',
      'Another fictional university found a similar result.', 'beforeafter'),
      [['a', 'Fixed photo protocol for 60 people, with averages shown.', 2], ['b', 'The study’s limits are stated openly.', 2], ['c', 'A separate university found a similar result.', 2], ['d', 'No product sold; the purpose is education.', 1], ['e', 'It has a university logo.', 0], ['f', 'The photos are large and clear.', 0]])
  ]);

  /* ---------- Case 5: AI / deepfake advice ---------- */
  defCase('m4.c5', 'AI/deepfake advice', 'Media literacy: AI-generated or deepfake advice', [
    post('m4.c5.a', 'ques', PO('Fictional video', '@WellnessWithVita (AI narrator)', '“AI narrator ‘Dr. Vita’: Sleep is the single cause of all mood problems. Sleep 9 hours and your mood will be perfect.”',
      'Labeled “AI-generated.” No person, group or credentials named.', 'No sources cited. Sleep affecting mood matches public guidance, but “single cause” and “perfect” are overstated.', 'Promotes a channel; sells nothing.',
      'Independent sources agree sleep affects mood, not that it is the only cause.', 'avatar'),
      [['a', 'No sources named, so claims can’t be checked.', 2], ['b', 'Independent sources don’t say sleep is the single cause.', 2], ['c', 'Overstated words: “perfect,” “single cause.”', 2], ['d', 'It is AI-generated, but that alone doesn’t decide truth.', 1], ['e', 'Part of it matches public guidance.', 1], ['f', 'The visuals are polished.', 0]]),
    post('m4.c5.b', 'cred', PO('Fictional health department video', '@RiversideHealthDept (AI-assisted)', '“AI-assisted summary: teens 13–17 need about 8–10 hours of sleep. Sources on screen and linked. Reviewed by our health educator.”',
      'Fictional county health department; human reviewer’s name and role listed.', 'Citations on screen and in the description link to the original guidance, which matches.', 'Public education; no product sold.',
      'The CDC and pediatric guidance give the same range.', 'avatar'),
      [['a', 'Sources shown and linked; they match the summary.', 2], ['b', 'A named human reviewed it; independent sources agree.', 2], ['c', 'No product sold; the purpose is education.', 2], ['d', 'AI help is disclosed.', 1], ['e', 'It has a health department logo.', 0], ['f', 'The narrator sounds confident.', 0]]),
    post('m4.c5.c', 'notc', PO('Fictional video', '@DrHaleOfficial?', '“Famous Dr. Hale (video): I take these gummies myself. They cure everything! Link in bio.”',
      'Account opened last week; lip-sync glitches, robotic voice; official page not linked.', 'No study cited; relies on the doctor’s apparent endorsement.', 'Link goes to a store; a countdown says the price ends tonight.',
      'The real Dr. Hale’s official page (fictional) denies endorsing gummies. A fact-check found the video synthetic.', 'avatar'),
      [['a', 'The doctor’s official page denies endorsing it.', 2], ['b', 'A fact-check found the video synthetic, with glitches.', 2], ['c', '“Cures everything” with no study cited.', 2], ['d', 'A countdown pushes a quick decision.', 1], ['e', 'The video looks very realistic.', 0], ['f', 'Many shares.', 0]])
  ]);

  /* ---------- Checklist application (3 pts) ---------- */
  var CL = [
    ['expert', 'Expertise: qualifications shown AND checkable?'],
    ['research', 'Evidence: cited research actually supports the claim?'],
    ['miracle', 'Language: miracle, instant or guaranteed wording?'],
    ['incentive', 'Purpose: product or affiliate incentive?'],
    ['pressure', 'Pressure: fear or urgency to push action?'],
    ['indep', 'Verification: independent sources can confirm it?']
  ];
  function checklist(id, text, art, tabs, ans) {
    return V(id, '', CL.map(function (c, i) {
      return P(c[0], c[1], 'radio', [['y', 'Yes', ans[i] === 'y' ? 1 : 0], ['n', 'No', ans[i] === 'n' ? 1 : 0]], { fixed: true, hint: 'Check the post’s tabs for this question.' });
    }), { vis: { type: 'post', post: { platform: 'Fictional feed', handle: art.handle, text: text, tabs: tabs, art: art.art } }, ans: ans });
  }
  W.defItem({ id: 'm4.check', m: 4, st: '4.6', pts: 3, cls: 'complex', d: 'A', topic: 'Applying a credibility checklist', src: 'Wildcats_Health_Media_Literacy deck + NLM MedlinePlus evaluation framework', kind: 'form',
    hint: 'Answer each question using only what the four tabs say, not your overall feeling.',
    why: 'A checklist checks each criterion on its own. Posts can have some strengths and some red flags; no single flag settles everything, and a verifiable credential does not replace evidence.',
    variants: [
      checklist('m4.check.a', '“HydroHero electrolyte chews: instant energy in 60 seconds, works for every athlete. Today only!”', { handle: '@HydroHero', art: 'bottle' }, {
        author: 'Sam Ortiz, sports dietitian (fictional), license number checkable.', evidence: 'One study on a different ingredient, in mice; none on these chews.', purpose: 'Sells the chews; banner says “Today only.”', indep: 'No independent source confirms the chews work.' },
        ['y', 'n', 'y', 'y', 'y', 'n']),
      checklist('m4.check.b', '“Stretch breaks help desk workers move more. Our trial of 120 employees is linked, with limits explained.”', { handle: '@OfficeWell', art: 'avatar' }, {
        author: 'Anonymous account; no names or credentials.', evidence: 'Links a fictional 120-person trial that measured movement breaks and states its limits.', purpose: 'Sells a stretching app (link in bio) but doesn’t push readers here.', indep: 'Two other fictional studies found similar results and link their data.' },
        ['n', 'y', 'n', 'y', 'n', 'y']),
      checklist('m4.check.c', '“This tea fixes sleep forever. Doctors are shocked. Order at the link in my bio.”', { handle: '@NightTeaNation', art: 'bottle' }, {
        author: 'A registered nurse (fictional); license checkable on a state site.', evidence: 'No studies cited; one customer story.', purpose: 'The page belongs to the tea shop; the link goes to its store.', indep: 'No independent source confirms it; the CDC gives sleep guidance but doesn’t mention the tea.' },
        ['y', 'n', 'y', 'y', 'n', 'n'])
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
