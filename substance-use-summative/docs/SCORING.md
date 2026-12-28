# Scoring model

* **Total: 100 points for every student**, regardless of which pool items they receive (checked by a unit test across 200 random versions; pool alternatives in a group always have equal point values).
* **Attempts.** An attempt is one press of **Check answer**. Changing an answer before pressing it costs nothing. After a wrong attempt the button stays disabled until the answer changes, so a student cannot waste an attempt by pressing twice.

| Result | Credit |
|---|---|
| Correct on attempt 1 | 100% of the question's points |
| Correct on attempt 2 | 85% |
| Correct on attempt 3 | 75% |
| Not correct after attempt 3 | 0%, the question locks, a short explanation appears |

* **One question at a time (since Dec 28, 2026).** A question that needs several decisions (sorting, matching, select-all) is asked as a run of single questions called **parts**, with feedback after each one. One part is on screen at a time. The question's points are shared equally among its parts and the table above applies to each part, so a student who gets 5 of 6 parts right on the first try earns 5/6 of the points. Question points, mission points and the 100-point total did not change.
* **Tries per part** are never more than the number of choices minus one: a Yes/No part has 1 try, a part with 3 choices has 2, a part with 4 or more choices has 3.
* **Feedback on a part:** "Right.", or "Not yet." while tries are left, or "The answer is ..." when they are gone. When the last part is done the student sees how many parts were right, the points and the explanation.
* **Rounding.** Part points are added up first and rounded to 2 decimals only at the end, so a perfect run is exactly 100.
* **Results page.** "First try" counts questions with every part right on the first try. "Partly correct" counts questions with some parts right.

* **Feedback text** for single questions is exactly: attempt 1 wrong "Not correct. Review the evidence and try again. 2 attempts remaining. Maximum available credit: 85%."; attempt 2 wrong "Not correct. 1 attempt remaining. Maximum available credit: 75%."; attempt 3 wrong "Maximum attempts reached." plus the explanation. No hints and no answer reveal before the lock.
* **With the Google Sheet reconnected** the page goes back to asking each question all at once, all or nothing, because the Apps Script scores whole questions.
* **Branching conversation (Simulation D).** One completed run through the conversation is one attempt. A run is correct when it contains no unsafe choice and the final meters meet the thresholds (Safety at least 85, Support at least 55, Pressure at most 45). 28 of the 325 possible paths qualify, so there are several good strategies (different combinations of assertive refusal, alternative, exit and support-seeking).
* **Persistence.** The attempt is written to storage **before** it is graded, so refreshing, closing the tab or losing power cannot undo it. An attempt that was in flight when a tab closed counts as used. A refresh comes back to the same part. An unfinished attempt from before Dec 28, 2026 starts over; a submitted one still shows its results card. In server-grading mode the server also counts every attempt.
* **Weighting by demand** (see `teacher-private/BLUEPRINT.md` for the generated table): recall/recognition about 16%, interpretation about 22%, application about 37%, analysis/evaluation about 25% of the points. Single items are worth 1 to 3 points, the multi-part simulations and sequences 3 to 5.

## Domain scores shown to students
Brain & Addiction 16, Nicotine/Tobacco/Vaping 15, Alcohol 18, Cannabis & Prescription Drugs 10, Opioids/Fentanyl/Emergency Response 16, Decision-Making & Refusal 17, Health Literacy 8 (points; the final synthesis case contributes to several domains).

## Where the code is
`js/scoring.js` (credit rules and totals), `js/engine.js` (attempt bookkeeping), `js/parts.js` (tries and order of parts), `js/partrunner.js` (the card students see), `tools/split.js` plus the private `authoring/parts.js` (how each question is split), `google-apps-script/Code.gs` `score_()` (server re-scoring). Tests: `tests/unit.test.js`, `tests/parts.test.js`, `tests/page.test.js`, `tests/gas.test.js`, `tests/e2e/behaviors.mjs`.
