# Wilmington Community Health Action Plan

A guided, single-file web app for Unit 3 (Community and Environmental Health). Students pick a real health problem in Wilmington, Delaware, research it, and build a public health action plan. The app is an organizer and walk-through: it tells students **what to look up and where to start**, checks that each part is filled in, and then builds a **report** and a **poster** from their own words. It never supplies answers, numbers or sources.

Student link (GitHub Pages): `https://knutetimothybrewer-lab.github.io/walk-with-the-teacher/wilmington-action-plan/`

## What students do (Unit 3 Day 5, about 30 minutes)

Since the Unit 3 v2 rebuild (Dec 2026) the app follows the **advocacy chain** taught on Day 5: problem, evidence, who is affected, who has the power to act, a realistic fix, the ask, and how you'd measure success. It runs in about 30 minutes after the Spend the Million activity, and the one-sentence pitch from Step 5 is what students say on Day 6 (Pitch Day). Items marked *(optional)* in each step's checklist never block the step and don't count as missing.

| Step | Minutes | Required | Optional |
|---|---|---|---|
| Start | 1 | Name, block | Partner |
| 1. Problem & who is affected | 6 | Issue, where, who is affected most, the problem (20+ words) | Healthcare vs. public health sort and lens (review from Day 2) |
| 2. Evidence & one local number | 8 | One source about Wilmington or Delaware with a source check (who made it, when, selling anything, do others agree: the SIFT moves from Day 4), one local number with its measure and source | A second source, a Delaware/US comparison, what the number can't prove |
| 3. Root cause & who has power | 6 | One root cause and why; a real decision-maker, their role, what they can do and a confirming link | Sentences for the other influence levels |
| 4. A realistic fix & how to measure it | 6 | Plan name, kind of action, what will happen, who and where; measure, target and date | Evidence that a similar fix worked |
| 5. The ask & poster | 5 | The one-sentence pitch ("We want ___ to ___ because ___") and the accuracy check | Poster text |
| 6. Reflect | optional | | Two reflection questions |
| 7. Report & poster | 2 | Save the report as a PDF | Poster PNG |

The rubric is now 8 criteria x 4 points = 32 (one per link in the chain). The page has the Español button; search phrases, site names and the printed report stay in English.

### Pacing inside the Day 5 block

- Model Step 1 on the board with an issue nobody is using (for example, flooding).
- Call a 2-minute warning for the local number about 15 minutes in.
- Push for a real name in Step 3 (a council member, a department head), not "the government."
- Nudge awareness-only plans toward changing a rule, a place or a service.
- Last 3 minutes: everyone reads their pitch to a partner and saves the report PDF. Anyone not done downloads a backup and finishes for homework.

If you want the full-length project later, every optional field is still there: students can add a second source, a comparison, the influences and the poster.

Each step opens with a short animated drawing of what the step is about (the city skyline, a neighborhood map, one patient vs. a whole population, documents being checked, comparison bars, rings of influence, a civic building, a milestone timeline, a line falling to a target, a megaphone and poster, a notebook, and the report printing). Picking an issue in Step 1 adds a small scene for that issue (a truck kicking up dust, a lead service line, a heat-island street, and so on). Animations play once when a step opens, keep a few gentle loops, use only CSS and inline SVG, and switch off for anyone whose device is set to reduce motion. They don't print.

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
- `RUBRIC` and `LEVELS`: the 8 criteria × 4 points (32 total) students see under **Rubric** and that print on the report.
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
