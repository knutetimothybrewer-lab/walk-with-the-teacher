# Unit 7: Nutrition & Physical Activity. Digital Summative

An interactive, self-grading, about 45-minute summative for 10th-grade health. Students move through seven missions (Fuel Lab, Label Detective, Movement Lab, Marketing Manipulation, Goal Builder, Food System, Health Decision Challenge). 100 points, up to three tries per question (100% / 85% / 75% / 0), a 90-minute limit, and a results card (name, block, date, score) that the student screenshots. Nothing is sent anywhere.

Student link: `https://knutetimothybrewer-lab.github.io/walk-with-the-teacher/unit7-nutrition-activity/` (add `#CLASS-CODE` so students do not have to type the code).

## One question at a time (Dec 28, 2026)

Sorting, matching, select-all, build-an-answer and red-flag questions are asked as a run of single questions ("Part 2 of 6") with feedback after each one. The weekly plan builder is now four single questions about one weekly plan. Each question's points are shared equally among its parts, so a student keeps credit for every part they get right; the totals did not change. A Yes/No part has 1 try, a part with 3 choices has 2, a part with 4 or more has 3. `authoring/parts.js` (private) holds the wording of the parts, `tools/split.js` the rules. An unfinished attempt from before this change starts over; a submitted one still shows its results card.

If the Google Sheet is ever reconnected, the page goes back to asking each question all at once, because the Apps Script scores whole questions.

## How the questions are protected (Dec 2026)

This repository is public, so no question, answer or answer key is stored here in readable form. The whole question file is published only as `content/sealed.json`, encrypted with the class code. The page asks for the class code (or takes it from a link that ends in `#CODE`), opens the file, and remembers the code on that device, so a refresh or a saved attempt keeps working. See `test-gate/gate.js`.

* There is no teacher preview on the student page. To see every question with its answer, use the answer key in the Unit's private Drive folder, or take the test in a private window.
* *Settings > Teacher reset* with the teacher code (in the Drive START HERE doc) wipes the attempt on that device. It opens no answers.
* Honest limit: a student who already has the class code can still dig answers out with developer tools, and older copies of some questions remain in this repository's history. Those questions were reworded or replaced in Dec 2026.

## Files

```
index.html                 the page
js/config.js               title, blocks, time limit, results options
js/                        app, engine, scoring, items, sims, figs, charts, visuals, results
content/sealed.json        GENERATED: the whole question file, encrypted with the class code
google-apps-script/        optional Google Sheet backend (off since Dec 2026)
tools/build.js             builds and seals the questions; tools/serve.js runs a local server
docs/                      blueprint, sources, discrepancies, security, QA report, troubleshooting
```

Private (in `health-tickets-private/unit7-nutrition-activity-private/`, git-ignored here): `authoring/` (every question with its answer, hints and explanation, and `parts.js`, the one-at-a-time wording), `teacher-private/ANSWER_KEY.md`, `google-apps-script/KeyData.gs` and `static-codes.json`.

## Change a question

1. Copy `authoring/` from the private repository into this folder and `static-codes.json` into `private/`.
2. Edit `authoring/m1.js` ... `m7.js`, then run `npm run build` and `npm test`. The build stops if a question is malformed or a version does not total 100 points.
3. Commit only `content/sealed.json` (and docs) here. Copy `authoring/`, `teacher-private/` and `KeyData.gs` back to the private repository.

## Change the class code

Put the new code in `private/static-codes.json`, run `npm run build`, commit `content/sealed.json`, and update the private repository and Drive.

## Tests

```bash
npm test                    # unit and backend tests (need authoring/ and private/)
node tests/e2e/run.mjs      # browser suite, a few minutes
```

## Reconnecting a Google Sheet

The old backend code is still in `google-apps-script/` and the settings are in `js/config.js` (`backendUrl`, `gradingMode`). The teacher dashboard and the full setup guide were removed from the site with the preview; both are in this repository's history before Dec 22, 2026.

## Privacy and health-positive design

Students enter only first name, last name and block. No weight, BMI, calorie restriction, dieting or body comparison appears anywhere, and foods are never labelled "good" or "bad". All products, brands, accounts and people are fictional. Font licenses: `assets/fonts/LICENSES.txt`.
