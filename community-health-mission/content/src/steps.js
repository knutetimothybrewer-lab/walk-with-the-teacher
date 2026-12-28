'use strict';
// ONE QUESTION AT A TIME (GitHub Pages build). Each question on the page is asked as a run of single questions called parts, with feedback
// after each one. This file holds only the public wording: the line asked for each field, the order, and which options are asked. The answers stay in
// private/keys.json, and the hints and reasons for single parts in private/step-notes.json. tools/steps.js turns both into parts.
//   ask    the question line for a field (every row or option of that field is asked with it)
//   asks   a different line for each plan control or budget pick
//   only   for select-all fields: which options are asked, in this order (default: all of them)
//   lead   a short set-up shown above every part of that question
module.exports = {
  VERSION: '2027.1.0',                                  // saved work from the all-at-once version is not mixed with this one
  minutes: { 1: 8, 2: 7, 3: 10, 4: 7, 5: 9, 6: 10 },    // guide only
  total: 'about 50 to 60 minutes',
  tutorial: {
    minutes: 2,
    steps: [
      'You are joining the county youth advisory team. Your job: investigate a fictional county, then present an evidence-based plan.',
      'Click a place on the county map to go there. Each place has an investigation panel on the left and questions on the right.',
      'Each question comes in short parts, one at a time. Pick an answer, press Check, and you find out right away.',
      'Parts with 4 or more choices give you 3 tries, 3 choices give you 2 tries, and Yes/No or two choices give you 1 try.',
      'Every part you get right earns points: first try = 100%, second try = 85%, third try = 75%. One miss does not cost you the whole question.'
    ],
    practice: {
      prompt: 'Practice question (not scored): when do you find out if a part is right?',
      options: [{ id: 'a', t: 'At the very end of the test' }, { id: 'b', t: 'Right after you press Check' }, { id: 'c', t: 'After you finish the whole question' }],
      correct: 'b', feedback: 'Right. Every part is checked as soon as you press Check.'
    },
    cards: [['One part at a time', 'You only see one short question. The next part appears after you finish the one you are on.'],
      ['Points', 'Try 1 = 100% · Try 2 = 85% · Try 3 = 75%. The parts of a question share its points equally.'],
      ['Keyboard', 'Tab moves between controls, arrow keys change the choice, and Enter presses Check or Next.']]
  },
  units: {
    'M1-U1': { fields: { f1: { ask: 'Which community condition does this show best?' } } },
    'M1-U3': { lead: 'Claim: “Trips to healthy food and health care take a long time without a car in Riverbend.”',
      fields: { f1: { ask: 'Does this place help prove the claim?', only: ['park', 'bus', 'hall', 'grocery', 'garden', 'clinic'] }, f2: { ask: 'Would long trips without a car be a big problem for this group?' } } },
    'M1-U4': { fields: { claim: { ask: 'Which claim fits the Riverbend evidence best?' }, reason: { ask: 'Which reason best supports that claim?' } } },
    'M1-U5': { fields: { pick: { asks: { p1: 'You have $1 million. Pick the first project to fund: one that removes a barrier to getting food or health care.', p2: 'Now pick a second project. It must fix a different barrier to food or health care and fit the money you have left.' } }, why: { ask: 'What is the best reason for funding this pair?' } } },
    'M2-U1': { fields: { f1: { ask: 'Is this mainly healthcare for one person, mainly public health for a population, or both?' } } },
    'M2-U3': { fields: { tri: { ask: 'In the picnic outbreak, which corner of the agent-host-environment triangle is this?' }, ord: { ask: 'The health department has collected and counted the case reports. Which step usually comes next?' } } },
    'M2-U4': { fields: { lvl: { ask: 'Which level of prevention is this?' }, who: { ask: 'Who most often does this job?' } } },
    'M3-U1': { fields: { vocab: { ask: 'Which risk idea does this show?' }, time: { ask: 'Is this health effect mainly short-term or long-term?' } } },
    'M3-U2': { lead: 'Soccer practice this afternoon. The AQI forecast is 135 to 155, and two players have asthma.', fields: { plan: { asks: {
      loc: 'Where should practice happen to cut smoke exposure the most?', dur: 'Suppose the team had to stay outside. How long should practice be?', inten: 'Suppose the team had to stay outside. How hard should they work?',
      mon: 'How should the coach check the air?', sens: 'What is the best plan for players who are more sensitive to smoke?', after: 'What should happen after practice?', who: 'Who should be able to change, pause or stop practice?', trig: 'When should the plan change?' } } } },
    'M3-U4': { fields: { min: { ask: 'Open the Noise tab. At 100 dBA, about how many minutes per day does the NIOSH recommended limit allow?' }, claim: { ask: 'A student goes to a 100-dBA concert for 30 minutes with no hearing protection. What is the best conclusion?' } } },
    'M3-U6': { fields: { m: { ask: 'Which type of water advisory fits best?' }, boil: { ask: 'A family is under a do-not-drink advisory for a chemical spill. They boil their tap water. What happens?' } } },
    'M4-U1': { fields: { who: { ask: 'Which community shows the greatest need on all four measures?' }, sup: { ask: 'Does the table support this statement?' } } },
    'M4-U2': { lead: 'Use the data table to compare East Junction with Lakeview.', fields: {
      diff: { ask: 'How many more asthma ER visits per 1,000 does East Junction have than Lakeview?' }, ratio: { ask: 'East Junction’s asthma ER rate is how many times Lakeview’s? (one decimal)' }, life: { ask: 'How many more years is Lakeview’s average life expectancy than East Junction’s?' } } },
    'M4-U3': { fields: { claim: { ask: 'Which claim does the table NOT support?' }, why: { ask: 'Why does the table not support that claim?' }, ind: { ask: 'A student lives in Pine Hills. What does the table tell you about that student’s own health?' } } },
    'M5-U1': { fields: { f1: { ask: 'Is this a real norm (measured by a good survey) or a perceived norm (what someone thinks others do)?' } } },
    'M5-U2': { lead: 'Look at the sponsored post in the studio.', fields: { cues: { ask: 'Is this a sign that money is behind the post?' }, false: { ask: 'Does being sponsored prove by itself that “boosts your focus” is false?' } } },
    'M5-U3': { fields: { f1: { ask: 'Which SIFT move is this?' } } },
    'M5-U5': { lead: 'Use the source cards in the studio.', fields: { q1: { ask: 'Which source best answers this: How common is energy-drink use among students in our county’s high schools right now?' }, q2: { ask: 'Which source best answers this: Does caffeine late in the day change how teens sleep?' },
      coi: { ask: 'Does this source make money directly from SparkUp sales?', only: ['E', 'C', 'A', 'D'] } } },
    'M6-U1': { fields: { cls: { ask: 'Is this awareness or advocacy?' }, ord: { ask: 'Your team has named the problem. Which planning step comes next?' } } },
    'M6-U2': { lead: 'The council got a weak air-quality plan. Fix it one piece at a time.', fields: { plan: { asks: {
      aud: 'Who should hear the plan? Pick someone with the power to act.', sol: 'What should change? Pick a clear, doable solution.', msg: 'Which message is accurate and respectful?', pers: 'What should players do to protect themselves until the policy passes?', eval: 'How will the team know the plan worked?' } } } },
    'M6-U3': { fields: { ms: { ask: 'What does this measure?' }, weak: { ask: 'Which is the weakest evidence that the plan improved protection?' } } },
    'M6-U4': { lead: 'Build an honest answer to the SparkUp post, one piece at a time.', fields: { plan: { asks: {
      fact: 'Which fact is accurate and has a source?', alt: 'Which healthier alternative should the message offer?', vis: 'Which picture should it use?', cta: 'What should the message ask teens to do?', tone: 'Which tone works best?' } } } },
    'M6-U5': { fields: { ev: { ask: 'Which is the best evidence for the problem?' }, why: { ask: 'What is the best reason for this choice?' } } }
  }
};
