# Wilmington Community Health Action Plan

A guided, single-file web app for Unit 3 (Community and Environmental Health). Students pick a real health problem in Wilmington, Delaware, research it, and build a public health action plan. The app is an organizer and walk-through: it tells students **what to look up and where to start**, checks that each part is filled in, and then builds a **report** and a **poster** from their own words. It never supplies answers, numbers or sources.

Student link (GitHub Pages): `https://knutetimothybrewer-lab.github.io/walk-with-the-teacher/wilmington-action-plan/`

## What students do (11 steps)

| Step | What students do | Unit tie-in |
|---|---|---|
| Start | Name, block, group members, see the rubric | |
| 1. Pick a problem | Choose one of 13 Wilmington issues (or a teacher-approved one), a neighborhood, the problem in their own words, why it matters locally, a research question | Problem |
| 2. Public health lens | Sort 10 actions as healthcare or public health (with feedback), name the population, explain why it is public health, find a disparity, say what the data cannot prove | Day 2: public health vs healthcare; disparity ≠ cause |
| 3. Evidence hunt | At least 2 sources (1 local, 1 government/university), each with a fact in their own words and a STOP check | Day 2: STOP |
| 4. Local numbers | One measure for Wilmington/New Castle County vs Delaware and/or the US, with year and source, what it shows and cannot prove | Data literacy |
| 5. Why it happens here | Individual, social, environmental, media and policy influences (4 of 5), each tied to a source; pick one root cause | Day 4: influences |
| 6. Who has power | Existing efforts and their gaps; a real, named decision-maker, their power, and a link confirming who they are | Day 5: audience |
| 7. Action plan | Type of action, prevention level, what/who/where/reach, 3 milestones, resources, barrier, evidence a similar solution worked, feasibility | Day 5: solution |
| 8. Measure success | Outcome measure with baseline/target/date, how it would be tracked, a process measure, unintended effects | Day 5: evaluation |
| 9. Message & poster | Pitch ("We want ___ to ___ because ___"), headline, key number, 2–3 facts with sources, call to action, techniques used, accuracy checks | Day 4–5: persuasive but accurate; awareness vs advocacy |
| 10. Reflect | The three Day 6 reflection questions, individually | Day 6 |
| 11. Report & poster | Preview, then Print/Save as PDF, copy into Google Docs, or download; poster as PNG or PDF in 5 print-style color themes (cream and brick, health department green, navy and gold, newsprint, brick red) and 2 layouts | Submit on Schoology |

Each step opens with a short animated drawing of what the step is about (the city skyline, a neighborhood map, one patient vs. a whole population, documents being STOP-stamped, comparison bars, rings of influence, a civic building, a milestone timeline, a line falling to a target, a megaphone and poster, a notebook, and the report printing). Picking an issue in Step 1 adds a small scene for that issue (a truck kicking up dust, a lead service line, a heat-island street, and so on). Animations play once when a step opens, keep a few gentle loops, use only CSS and inline SVG, and switch off for anyone whose device is set to reduce motion. They don't print.

Each step ends with a **Before you move on** checklist (word minimums, required links, sources). Anything left blank shows up as **[missing]** on the report, and the report ends with a completion check and a blank scoring table for you.

## What students turn in

1. **Report**: Step 11 → *Print / Save report as PDF* (Destination: Save as PDF). They can also copy it into a Google Doc.
2. **Poster**: Step 11 → Poster tab → *Download poster (PNG)*.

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
- `SORT_ITEMS`: the 10 healthcare vs public health practice items.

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

- Calling clinics, prescriptions or surgery "public health" (Day 2 warm-up: county vaccine clinics were often put under doctors). Step 2's sort targets this directly.
- Treating a disparity as proof of cause ("this neighborhood has more asthma, so it's the trucks"). Steps 2 and 4 ask what the data cannot prove.
- Awareness-only plans ("make posters so people know"). Step 7 nudges toward changing a rule, place or service; Step 9's call to action must ask a decision-maker for a specific action.
- Decision-makers who can't act (asking a principal to change a state law). Step 6 asks whether the person has that power.
