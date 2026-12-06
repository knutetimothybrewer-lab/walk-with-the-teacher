# Inside the Influence: build plan

A self-paced, animated health-education module about recreational, street and illegal drugs for Grades 9-12.
It is one self-contained `index.html` with no build step, no frameworks and no external assets.

**Location:** `inside-the-influence/index.html`. The repo root `index.html` is already the W.I.L.M.U. High walk-through,
so this module gets its own folder, like every other app in this repo. Student link once Pages is on:
`https://<user>.github.io/walk-with-the-teacher/inside-the-influence/`

## 1. File architecture (one file, five script sections)

| Section | What's in it | Edit it to... |
|---|---|---|
| `CONFIG` | `SUBMIT_URL` (empty), `STORAGE_KEY`, `CODE_SALT`, `TIME_BUDGET_MIN`, `LEGAL_VERIFIED` date | wire up Google Forms, change the budget |
| `PEOPLE` | the cast for the character rig (skin, hair style, shirt, accessories) | add or restyle characters |
| `CONTENT` | `primer`, `modules[]`, `closing`, `refs` as plain JS objects | change any text, question, hint, tag or law |
| Components | `Character`, `Body` (cutaway and particles), `Brain` (regions and dopamine path), `Synapse` (8 mechanism modes), `Meters`, `Timeline`, `Quiz` | change visuals |
| Engine | step list, router (`#/step-id/cue`), localStorage, timers, transitions, keyboard, modal replay, results, practice, print, test hooks (`window.ITI`) | change behaviour |

### Content schema (one module)

```js
{ id:'m1', title:'Alcohol', color:'#…', cls:'Depressant', street:[…], routes:['swallowed'],
  meet:{ lead, deeper },
  journey:{ route:'swallowed', cast:'maya', cues:[{ cap, more, body:{stomach:'hl'}, brain:{pfc:'low'},
            synapse:{mode:'gaba', nt:'GABA', drug:'alcohol'}, meters:{hr:0,br:-1,rt:1,da:1}, face:'relaxed', particles:true }] },
  timeline:{ phases:[{ k:'onset', when:'…', think, mood, body, face, level }] },
  effects:{ short:[{t,where}], long:[…], od:{ title, signs:[…], act } },
  legal:{ federal, schedule, de:[…], teen:[{k:'Driving', t}], verified:'YYYY-MM-DD', cites:[…] },
  scenario:{ cast:['ava','leo'], lines:[{who,say}], ask, choices:[{t, fb, tone}] },
  myths:[{ myth, fact }],
  check:[ { id, type:'mc'|'match', prompt, options|pairs, hint/tag per wrong option, explain, reveal,
            replay:{ step:'journey', cue:2 }, review:false|'m1' } ] }
```

## 2. The screen flow and time budget

The budget is 35 minutes. Twelve full modules at about 2 minutes each leave no slack once questions are added,
so I recommend the fold your brief allows: **11 modules, about 2.5 minutes each**.

- DXM (cough medicine) is already in #9 (dissociatives).
- Kratom, tianeptine ("gas station heroin") and other "gas station" products become a card in #10, which is retitled
  **"Inhalants and store-shelf products"**. Both are about products that look legal or harmless because a store sells them.

| Part | Screens | Est. time |
|---|---|---|
| Welcome (name and period, stored locally only) | 1 | 0.5 min |
| Primer: reward pathway, teen brain and PFC, tolerance/dependence/addiction | 3 | 2 min |
| 11 modules × (Meet, Journey, Timeline, Effects, Legal, Scenario, Myths, 3 questions) | 11 × 10 | 27.5 min |
| Closing: refusal skills, helping a friend, naloxone and overdose, where to get help, references | 5 | 4 min |
| Results | 1 | 1 min |
| **Total** | **≈ 120** | **≈ 35 min** |

**Per-module budget (150 s):** Meet 12 · Journey 25 · Timeline 15 · Effects 20 · Legal 15 · Scenario 15 · Myths 12 · 3 questions × 12.
To fit that budget, on-screen text is short. The mechanistic depth lives in the captions (receptor, neurotransmitter, why).
Optional **"Go deeper"** expanders hold more and are not counted in the time.

**Legal screens stay short:** the teen consequences that every drug shares (school discipline, sports, college aid, jobs,
Delaware's Good Samaritan overdose law) are taught once in the primer's last screen and the closing. Each module's Legal
card shows only what is specific to that substance: its federal schedule, Delaware status and penalties, and age-21 rules.

**Questions per module:** 2 on the module plus 1 mixed-review question that revisits an earlier module (Module 1's revisits
the primer), so 33 scored questions in all. Each module mixes multiple choice and drag-to-match.

## 3. Engine behaviours (built in stage 2)

- **Navigation:** Next/Back buttons, ←/→ and PageUp/PageDown keys, a module map menu, and hash routes (`#/m4-journey/2`)
  so the results page can jump to an exact replay point. Next is locked only on an unanswered question.
- **Progress:** a bar, "about N min left" (from the per-screen estimates of the screens remaining), and actual time per
  screen and in total. Time only counts while the tab is visible, and gaps longer than 2 minutes are capped.
- **Saving:** everything is in `localStorage`. A refresh resumes on the same screen with every attempt kept.
- **Student-triggered animation:** every animation is a list of cues that the student moves through with "Next part ▶".
  Nothing auto-advances. **Skip animation** jumps to the end state and opens the full caption transcript.
  `prefers-reduced-motion` (and a Reduce motion toggle) shows still frames with no particles moving.
- **Accessibility:** a live caption region (`aria-live`), ARIA labels on every SVG, visible focus rings, drag-to-match that
  also works by keyboard and click (pick an item, then pick a slot), and colour contrast of 7:1 or better for body text.
- **Get help footer:** on every screen. 988 · SAMHSA 1-800-662-4357 · Poison Control 1-800-222-1222 · 911, with `tel:` links.

## 4. Reusable visual system

- **Character rig:** `Character(person, {face, pose})` gives 7 cast members with varied skin tones, hair (curly, short,
  buzz, ponytail, long, bun, hijab), glasses and jersey. There are 11 expressions and 6 poses (stand, wave, think, shrug,
  slump, stop-hand). Nurse Rivera, the school nurse, is the guide.
- **Body cutaway:** a neutral anatomical figure with brain, nose, mouth, lungs, heart, liver, stomach, intestines, muscle,
  hormone glands and blood vessels. Organ states are `hl` (active), `warn` (risk) and `low`. Six particle routes run on
  `requestAnimationFrame` along SVG paths: inhaled, swallowed, nasal, injected (arm, with no needle shown), oral tissue
  (pouches) and muscle.
- **Brain panel:** a side view with PFC, nucleus accumbens, VTA, amygdala, hypothalamus, hippocampus, motor cortex,
  cerebellum and brainstem. States are `hl`, `low`, `mature` and `dev`, and the VTA→NAc→PFC dopamine path animates.
- **Synapse panel:** a mechanism animation with modes for normal, reuptake block (cocaine), transporter reversal
  (meth, MDMA), receptor agonist (opioids, THC, nicotine), GABA boost (alcohol, benzos), receptor block (ketamine, DXM,
  caffeine), extra release and fewer receptors (tolerance).
- **Meters:** heart rate, breathing, reaction time and dopamine signal, shown only on a qualitative 5-step scale
  ("much lower" to "much higher"). They never show numbers or potency.
- **Timeline:** an intensity curve with phase buttons for Onset, Peak, Comedown and After. Each moves a playhead and shows
  the character's thinking, mood and body.

## 5. Scoring engine (built in stage 2)

- Every question is worth 1 point. Credit is 1.0 on the 1st attempt, 0.5 on the 2nd and 0 after that.
- After a wrong first attempt: a targeted hint for that misconception tag, the chosen option grayed out, the options
  reshuffled, a **Replay that part** button that opens the exact animation cue in a modal, and the indicator changes to
  "Attempt 2 of 2: half credit".
- After a wrong second attempt: the answer is shown with a mechanistic explanation and a replay link, and **Got it** must be
  clicked before Next unlocks.
- A correct answer gets a one-sentence explanation of why.
- Drag-to-match is judged as a whole item. After a miss, correct pairs stay placed, wrong ones return to the tray, and the
  exact wrong pairing can't be dropped again.
- Each question records attempts, credit, time spent, misconception tags fired, and the result (first, second or missed).
- No running score is shown during the lesson.

## 6. Results page (stage 4)

Overall score with the formula visible ("credit earned ÷ questions × 100"), time spent, and First try / Second try / Needs
review counts overall and per substance (animated stacked bars). Concepts to review are grouped by misconception tag, each
with a "Replay" jump. There is a **Practice mode** (labelled, never changes the official score), **Copy results** (score,
counts, time and code), **Print / Save as PDF** (print stylesheet) and a completion code: an 8-character FNV-1a hash of
name|period|score|counts|timestamp. A `?verify` teacher panel recomputes the code. `SUBMIT_URL` is empty by default, so
nothing leaves the browser.

## 7. Content outline (stage 3, researched and verified then)

**Primer (3 screens):** (1) the reward pathway: VTA → nucleus accumbens dopamine, with a natural reward vs. a drug surge.
(2) The teen brain: development runs back to front, and the PFC matures into the mid-20s ("accelerator before brakes").
(3) Tolerance (receptor downregulation), dependence (withdrawal) and addiction (substance use disorder: compulsive use
despite harm, treatable), plus the consequences every drug shares.

| # | Module | Class | Main mechanism shown | Routes animated |
|---|---|---|---|---|
| 1 | Alcohol | Depressant | GABA-A boost and NMDA (glutamate) block, indirect dopamine, liver metabolism, brainstem depression | swallowed |
| 2 | Nicotine, vaping, pouches | Stimulant | nicotinic ACh receptor agonist → dopamine release, rapid tolerance, adrenaline | inhaled, oral tissue |
| 3 | Cannabis | Cannabinoid | THC on CB1 receptors (hippocampus, cerebellum, PFC), edible delay via the liver | inhaled, swallowed |
| 4 | Opioids and fentanyl | Opioid | mu-opioid agonist → brainstem breathing suppression, counterfeit pills | swallowed, inhaled, injected |
| 5 | Prescription stimulants | Stimulant | dopamine and norepinephrine reuptake block, the "study drug" myth | swallowed, nasal |
| 6 | Benzodiazepines | Depressant (sedative) | GABA-A boost, counterfeit "bars" containing fentanyl or other sedatives | swallowed |
| 7 | MDMA | Stimulant/empathogen | serotonin transporter reversal, overheating, hyponatremia, depletion | swallowed |
| 8 | Cocaine and meth | Stimulant | reuptake block vs. transporter reversal, heart risk | nasal, inhaled, injected |
| 9 | Psychedelics and dissociatives (+DXM) | Hallucinogen/dissociative | 5-HT2A agonist vs. NMDA block | swallowed |
| 10 | Inhalants and store-shelf products (+kratom, tianeptine) | Depressant / various | sudden sniffing death (heart), hypoxia; kratom and tianeptine on opioid receptors | inhaled, swallowed |
| 11 | Anabolic steroids | Hormone (Schedule III) | androgen receptors, HPG-axis shutdown, growth-plate closure | swallowed, muscle |

**Closing (5 screens):** refusal skills (a practice scenario), helping a friend (what to say, who to tell), naloxone and
overdose response (signs, call 911, Narcan, rescue position, Delaware Good Samaritan law), where to get help, references.

**Sources (verified by web search in stage 3, with a "last verified" date):** NIDA, CDC YRBS 2023, Monitoring the Future
2025, DEA Drug Fact Sheets / *Drugs of Abuse*, SAMHSA, FDA, Delaware Code Titles 4, 11, 16 and 21, the Delaware Marijuana
Control Act, the DIAA handbook, and federal student aid (FAFSA). No statistic goes in without a source.

## 8. Test plan (stage 5)

Playwright: walk the whole flow, then check a correct first try (1.0), wrong then right (0.5), wrong twice (0 plus Got it
gating), and drag-to-match by keyboard and by pointer. Also check the score arithmetic against the stored records, a
refresh mid-question, practice mode leaving the score unchanged, the print media view, a 390×844 phone and a 1366×768
Chromebook viewport, reduced motion, and zero console errors.
