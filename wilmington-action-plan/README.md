# Wilmington Community Health Action Plan

A guided, single-file web app for Unit 3 (Community and Environmental Health). Students pick a real health problem in Wilmington, Delaware, research it, and build a public health action plan. The app is an organizer and walk-through: it tells students **what to look up and where to start**, checks that each part is filled in, and then builds a **report** and a **poster** from their own words. It never supplies answers, numbers or sources.

Student link (GitHub Pages): `https://knutetimothybrewer-lab.github.io/walk-with-the-teacher/wilmington-action-plan/`

## What students do (one 90-minute block)

| Step | Minutes | What students do | Unit tie-in |
|---|---|---|---|
| Start | 2 | Name, block, partner; see the 90-minute plan and the rubric | |
| 1. Problem & public health lens | 12 | Pick one of 13 Wilmington issues, skim 1–2 searches, name the place and who is most affected, describe the problem; sort 6 actions as healthcare or public health (with feedback); explain why their issue is public health | Day 2: public health vs healthcare |
| 2. Evidence & one local number | 20 | Two sources (one about Wilmington or Delaware): title, publisher, link, one fact in their own words, STOP checkboxes and a trust rating. One Wilmington/New Castle County number with year and source (a Delaware or US comparison is optional), what it measures, and what it can't prove | Day 2: STOP; disparity ≠ cause |
| 3. Causes & who decides | 12 | One sentence for any 3 of 5 influences (individual, social, environment, media, policy), pick a root cause; name a real decision-maker, what they can do, and a link confirming who they are | Days 4–5: influences, audience |
| 4. Plan & how to measure it | 15 | Plan name, type of action, what will happen, who and where; one piece of evidence that a similar solution worked; a measure, target and date | Day 5: solution, evaluation |
| 5. Message & poster | 15 | Pitch ("We want ___ to ___ because ___"), headline, key number (pre-filled from Step 2), problem and plan lines, one more fact with a source, call to action, techniques used, accuracy check | Days 4–5: persuasive but accurate; awareness vs advocacy |
| 6. Reflect | 6 | Two of the Day 6 reflection questions, individually | Day 6 |
| 7. Report & poster | 8 | Print/Save the report as PDF and download the poster PNG | Submit on Schoology |

Writing boxes have sentence starters in grey and short word minimums (mostly 10–25 words). Each step shows its minutes in the side menu and at the top of the step.

### 90-minute pacing plan

- **0:00–0:05** Hook and launch. Open the page, model Step 1 on the board with an issue nobody is using (for example, flooding), and point out the clock times.
- **0:05–0:19** Steps Start and 1. Circulate during the sort; the vaccine-clinic item is the Day 2 misconception.
- **0:19–0:40** Step 2. The biggest step. Call a 2-minute warning at 0:35 for the local number. Students who can't find a city number may use a New Castle County number.
- **0:40–0:52** Step 3. Push for a real name (a council member, a department head), not "the government."
- **0:52–1:07** Step 4. Nudge awareness-only plans toward changing a rule, a place or a service.
- **1:07–1:22** Step 5. Check that the poster's key number matches the source.
- **1:22–1:28** Step 6, done silently and alone.
- **1:28–1:30** Step 7. Download both files and submit. Anyone not done downloads a backup and finishes for homework.

If you have more time, add back depth: a third source, a Delaware vs US comparison, or a gallery walk of posters.

Each step opens with a short animated drawing of what the step is about (the city skyline, a neighborhood map, one patient vs. a whole population, documents being STOP-stamped, comparison bars, rings of influence, a civic building, a milestone timeline, a line falling to a target, a megaphone and poster, a notebook, and the report printing). Picking an issue in Step 1 adds a small scene for that issue (a truck kicking up dust, a lead service line, a heat-island street, and so on). Animations play once when a step opens, keep a few gentle loops, use only CSS and inline SVG, and switch off for anyone whose device is set to reduce motion. They don't print.

Each step ends with a **Before you move on** checklist (word minimums, required links, sources). Anything left blank shows up as **[missing]** on the report, and the report ends with a completion check and a blank scoring table for you.

## What students turn in

1. **Report**: Step 7 → *Print / Save report as PDF* (Destination: Save as PDF). They can also copy it into a Google Doc.
2. **Poster**: Step 7 → Poster tab → *Download poster (PNG)*.

Both go to Schoology.

## Saving work

Work saves automatically in the browser on that device (localStorage). Students should press **Download backup** at the end of each class; **Load a backup** restores it on any device. Clearing browser data or switching Chromebooks without a backup loses the work.

## Academic honesty features

- The app gives search phrases and home pages only. Students find every fact, number and source.
- Facts must be written in the student's own words; word minimums guide length.
- If a student pastes a large block of text (80+ characters, not a link) into a field, the report's footer lists which fields, for your awareness. Turn this off with `flagPastes: false`.
- The poster footer and report cite the student's sources; poster numbers are tied to a chosen source.
- The healthcare-vs-public-health sort records the first-try score on the report.

## Settings you can change

At the top of the `<script>` in `index.html`:

- `CONFIG`: course name, teacher name, where students submit, minimum number of sources, block names, paste flag.
- `RUBRIC` and `LEVELS`: the 10 criteria × 4 points (40 total) students see under **Rubric** and that print on the report.
- `TOPICS`: the issue cards, their guiding question, search phrases and starting sites. Add or remove freely.
- `SORT_ITEMS`: the 6 healthcare vs public health practice items.

To reset a Chromebook between students, use **Start over** on the first screen.

## Teacher reference: real Wilmington issues (not shown to students)

Use these to check student work and guide groups. They are **not** in the app so students do the finding themselves. Numbers were checked on December 6–7, 2026; confirm anything you plan to grade against.

- **State priorities.** Delaware's State Health Improvement Plan 2025–2028 (Division of Public Health) names mental health, chronic disease, maternal and infant health, avoidable injury (including firearms) and premature death/overdose. It reports 531 overdose deaths in 2023 (53.8 per 100,000 vs 33.5 US), infant mortality of 6.1 per 1,000 (2018–2022) with 11.3 for non-Hispanic Black infants vs 3.4 for white infants, and an average of 123 gun deaths and 305 gun injuries a year (2019–2023). [SHIP PDF](https://dhss.delaware.gov/wp-content/uploads/sites/10/2025/09/Final-State-Health-Improvement-Plan_09032025.pdf)
- **Overdoses.** Delaware reported 527 confirmed drug deaths in 2023 and 338 in 2024, a drop of about 36% (State of Delaware news, April 28, 2025). Good discussion of what a drop does and doesn't prove.
- **Violence.** WHYY (Aug 31, 2026): Mayor John Carney created an Office of Community Safety led by John Cook, who previously ran the state Group Violence Intervention office. Shootings fell from 101 people shot and 25 killed in 2024, to 84 shot and 10 homicides in 2025, to 58 shot (12 minors) and 7 homicides so far in 2026. City population is about 71,000.
- **Lead pipes.** WHYY (Feb 28, 2025): University of Delaware Water Resources Center students found about 2,000 lead service lines among about 70,000 in the Wilmington system, with about 14,000 of unknown material; roughly $3,000 per line and an expected timeline of about 13 years. The city's [Lead Reduction Program](https://wilmingtondewater.gov/204/Lead-Reduction-Program) page lists the inventory.
- **Truck traffic and air (Route 9 / Southbridge).** Spotlight Delaware (Aug 20, 2024): residents along the Route 9 corridor, including Southbridge, report dust and traffic from industry and Port trucks; a 2017 Union of Concerned Scientists report found elevated pollution risks; traffic on one road rose about 80% from 2020 to 2023. New Castle County Council passed an ordinance on July 9, 2024 (sponsored by Jea Street) for truck enforcement cameras with $250/$500 fines. Decision-makers: County Council, DelDOT, DNREC.
- **Food access.** WHYY (June 1, 2021): the Northeast Boulevard area between Eastlake and Riverside described as a food desert; community responses include The Produce Spot, community fridges and REACH Riverside. Delaware's Grocery Initiative has awarded state grants (2026 awardees announced May 27, 2026).
- **Heat.** UD's Climate Hub and DNREC ran heat-island mapping in Wilmington in 2023 (UDaily, Feb 2024), useful for heat and tree-canopy plans.
- **Data sites.** CDC PLACES (updated Dec 2025) gives city- and census-tract estimates for Wilmington; County Health Rankings gives New Castle County vs Delaware vs US. Delaware's My Healthy Community portal is being moved to data.delaware.gov, so students may hit redirects there.

### Common misconceptions to watch for

- Calling clinics, prescriptions or surgery "public health" (Day 2 warm-up: county vaccine clinics were often put under doctors). Step 1's sort targets this directly.
- Treating a disparity as proof of cause ("this neighborhood has more asthma, so it's the trucks"). Step 2 asks what the number cannot prove.
- Awareness-only plans ("make posters so people know"). Step 4 nudges toward changing a rule, place or service; Step 5's call to action must ask a decision-maker for a specific action.
- Decision-makers who can't act (asking a principal to change a state law). Step 3 asks what the person can actually do and for a link confirming who they are.
