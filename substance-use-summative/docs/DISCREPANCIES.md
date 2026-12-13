# Read this: things to confirm against YOUR instruction

## 0. Alignment with the Unit 4 simulations (Dec 2026)
The unit now has self-paced lessons in this repo: `unit4-day1-synapse-lab/` (brain, tolerance, withdrawal, DSM-5-TR criteria), `unit4-day2-vape-ad-lab/` (nicotine, aerosol, marketing tactics), `unit4-day3-one-night/` (standard drinks, BAC, Delaware 0.02 under-21 limit, alcohol poisoning, bystander action), `unit4-day4-pills-and-fentanyl/` (cannabis, counterfeit pills, 2 mg fentanyl, Rx safety, overdose steps, naloxone, Delaware 911 Good Samaritan law), `unit4-day5-group-chat/` (influences, refusal moves including the broken record) and `unit4-day6-case-files/` (review). They were checked against the missions:

| Lesson | Missions that assess it |
|---|---|
| Day 1 Synapse Lab | Mission 1 (reinforcement, tolerance, withdrawal, dependence, SUD cases, risk and protective factors). `c-sud` now names the DSM-5-TR thresholds taught in the lab. |
| Day 2 Vape Ad Lab | Mission 2 (aerosol vs. smoke, youth vaping trend) and `p2` in Mission 6 (marketing, flavors, design, social media) |
| Day 3 One Night | Mission 3 (depressant, standard drinks, BAC model, myths, alcohol poisoning, consent, driving). `as-drive` now mentions Delaware's 0.02 limit. |
| Day 4 Pills and Fentanyl | Mission 4 (cannabis, edibles, driving) and Mission 5 (counterfeit pills, naloxone, overdose sequence). `ov2` now mentions Delaware's 911 Good Samaritan law. |
| Day 5 Group Chat | Mission 6 (pressure, refusal builders, group-chat simulation, helping a friend) |

Wording differences that remain: the summative says "repeat" where the Day 5 lesson says "broken record," and the lessons teach DSM-5-TR thresholds and Delaware laws only in explanations, not as separately scored items.

## 1. The unit's source files were not available
The brief said the project folder contained the unit's instructional materials and asked that they be read first. This repository and the connected Drive contained **no substance-use slides, handouts or notes** (only other health units: mental health, gambling, stress). Therefore:
* The **content map** follows the topics, vocabulary and distinctions listed in the assignment brief (sections A to I), and publicly documented terminology from NIDA, NIAAA, CDC, FDA, SAMHSA and the Surgeon General.
* Your slides may use different wording, different numbers, or emphasize different examples. The item bank is built so each question's wording is easy to edit (`authoring/`).

**What to do:** compare `teacher-private/QUESTION_BANK.md` to your slides. Where vocabulary differs (for example "substance use disorder" vs "addiction", "physical dependence" vs "dependence", how many standard drinks count as a binge, naloxone steps), edit the authoring file and run `npm run build`. If you send the slides or handouts later, the content map and any mismatches can be corrected quickly.

## 2. Specific items worth checking
| Item | Why |
|---|---|
| `n5` timeline dates | Dates are public record, but your unit may use different milestones |
| `a-tab`, `ae-binge` | BAC effect descriptions and the binge definition vary by source and by age; the question avoids exact drink counts |
| `ov3` (five-step response) | Local protocols differ slightly on order (check/call/naloxone/position/stay). Items teach: call 911, naloxone if available, support breathing, stay |
| `o4` ("naloxone ... usually causes serious harm if given to someone who did not take an opioid") | Marked **not true**, consistent with public-health guidance that naloxone has no meaningful effect without opioids; confirm it matches your unit |
| Good Samaritan laws | Taught in Day 4 (Delaware); mentioned in the `ov2` explanation, not scored separately |
| Not directly assessed | Nonverbal refusal (body language), the "broken record" technique by name (the refusal builder uses it, as "repeat" or "alternative"), cannabis effects on mood and perception as separate items (they appear inside `c1` and `cs-drive`), and prescription-opioid dependence risk as a standalone item (covered in `c-dep`, `o4`, `cs`) |
| Graph values | See `SOURCES.md` for which values are confirmed and which should be spot-checked |

## 3. Design decisions that differ slightly from the brief
* **Length:** exactly 58 scored questions per student in every version (pools swap equivalent items), 100 points, estimated 54 minutes of item time plus orientation. The estimate is from reading-and-response length; **time a pilot class** and adjust.
* **Chart library:** charts are hand-built in SVG (no Chart.js) so the project has no external requests and works offline on school networks.
* **Fonts:** self-hosted open fonts copied from this repository's other assessments.
* **Grading mode:** the default keeps hashed keys in the page for simplicity; the stricter server-grading build is supported (`SECURITY_AND_INTEGRITY.md`).
