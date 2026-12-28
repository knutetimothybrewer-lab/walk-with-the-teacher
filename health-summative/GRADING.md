# GRADING.md — exactly how scores are calculated

Everything below is implemented in `js/engine/scoring.js`, `js/engine/parts.js` and `js/engine/grade.js` and covered by the unit tests in `tests/unit/` (`npm test`). The end-to-end test (`npm run test:e2e`) also recomputes the final percent *independently* from the content files and checks that it matches what the app shows.

## 1. Attempts and credit

A question, or one part of a question, allows up to **2 attempts** (`maxAttempts` in `config.js`). When there are only two choices (Yes/No, or two boxes) there is **1 attempt**, because a second try would give the answer away. Credit depends on the attempt on which the student gets it right (`attemptCredit` in `config.js`):

| Solved on | Share of the points |
|---|---|
| Attempt 1 | **100%** |
| Attempt 2 | **50%** |
| Not solved after attempt 2 | **0%** for the unsolved part. The correct answer and the explanation are then shown. |

After a **wrong** attempt the student sees a *hint* (a misconception-specific hint for the option they chose, if one is written; otherwise the question's general hint), never the answer. After a **correct** answer they see a short "why" tied to the lesson.

## 2. Points per question

* Default: **1 point** for a question with 1–3 sub-parts.
* Multi-part questions are weighted by their number of sub-parts (`pointsBySubparts` in `config.js`): **4–6 sub-parts = 2 points, 7 or more = 3 points**.
* An individual question can set its own `points` in the content file.

A *sub-part* is: one answer for a single-choice question; one **correct** option for a select-all question; one **card or row** for a sorting, matching, ordering or tagging question.

## 3. Questions with parts (sort, match, tag, select-all)

Students answer these **one part at a time** and get feedback right after each part. Every card, row or option is its own short question: a sort asks where one card goes, a match asks for the answer to one row, and a select-all asks Yes or No about one option at a time. (A few long select-alls leave out one or two obviously wrong options.)

* The parts share the question's points **equally**. A 2-point question with 4 parts is worth 0.5 a part. The question's points and the test total did not change.
* Each part earns its share × the credit for the attempt it was solved on (100% or 50%). A missed part earns 0 and shows its answer.
* **The question's score is the sum of its parts.** Nothing is rounded before the parts are added.
* A finished part is locked. Students can look back at it but not change it. A refresh opens the same part with the same attempts used.
* If time runs out in the middle of a question, the finished parts still count.
* "Right on the first try" counts (station page, Items and Reteach tabs) mean **every** part was right on its first attempt. The Sheet's "attempts" for such a question is the most used on any one part.
* On the review page: all parts right = *Correct*; some = *Partly correct (5 of 6 parts)*; none = *Not correct*.

Worked examples:

| What happens | Score |
|---|---|
| 4-card sort with 4 boxes, 2 points: all right on attempt 1 | 4 × 0.5 = **2.00** |
| Same sort: 3 cards right on attempt 1, one on attempt 2 | 3 × 0.5 + 0.25 = **1.75** |
| Same sort: 3 cards right on attempt 1, one missed | **1.50** |
| Select-all with 6 parts, 2 points: 5 right | 5/6 × 2 = **1.67** |

To show a question all at once the old way, add `split: false` to it in the content file. It is then graded as a whole: each attempt gives a fraction (select-all: right picks − wrong picks, over the number of right options; sort/match/tag: cards in the right place, over all cards), and the best attempt counts.

## 3b. Unscored checkpoints

A question with `points: 0` is a **checkpoint**: practice that students must finish but that never changes a score. It uses the same tries, hints and explanations. It is left out of the points total, the per-station and per-topic percents, and the data sent to your Sheet, and it shows "practice, not scored" instead of a credit percentage.

## 4. Skipped questions

Questions that involve scenarios some students may find uncomfortable have a **Skip this question** button (a "Skip this scene" button for the two conversation scenes). A skip earns **full credit** for the question (for a scene, all of its steps), is logged only as `skipped` (no answers, no attempts), and is excluded from the "first-attempt correct" statistics on the Items and Reteach tabs.

## 5. Final score

```
final % = (sum of credit earned over all questions) ÷ (sum of points possible) × 100
```

Rounded to a whole percent **half-up** at the very end only (e.g., 73.5 → 74). The final screen says **"Your final score: XX%"** plus the points (e.g., "92.4 out of 100 points"), a per-station breakdown (the same formula within each station) and a per-topic breakdown (used for "Strongest area" and "Worth another look"; a topic needs to be below 80% to be listed there).

If you remove questions (`disabledItems` in `config.js`) or turn the Capstone off (`capstone.enabled: false`), "points possible" shrinks to match.

## 6. Randomization

Station order is fixed. Within a station, question order and option order are shuffled per student with a seeded generator (seed = name + period + class code + retake number). A page refresh never reshuffles. A retake gets a new seed. Cards in a "match" activity are shuffled but the target rows stay in order. Some questions are pinned (`fixed: true`) when their order matters for learning: the Station 4 explorer, the first two Station 8 questions, and every Capstone section. No more than 3 consecutive entries share the same interaction kind, except the 3- or 4-step conversation scenes, which stay together.

## 7. What the credit rule does *not* do

* It does not penalize skips, help-button opens or time.
* There is no timer that locks anyone out. The "about N min left" note is a guide only and can be hidden per student (`extendedTime`).
* The score is computed in the student's browser. See README "Honest limits" for what that means and the server-grading upgrade path.
