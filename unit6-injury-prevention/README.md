# Mission Safe: Unit 6 Injury Prevention and Safety (digital summative)

A mission-based, auto-graded summative for High School Health. Five missions, each with an interactive simulation that unlocks its scored questions. 100 points over 20 questions when finished, a 90-minute server-enforced limit (designed to take about 70), up to three tries scoring 100% / 85% / 75%. A static front end (GitHub Pages) talks to a Google Apps Script web app bound to a Google Sheet you own.

> **Dec 17 2026: realigned to the v2 unit (see the end of `docs/BLUEPRINT.md`). Missions are now Not an Accident, First Five Minutes, Safe at Work and in the Shop, Home Base, and Eyes Up; 22 questions, 100 points.**
>
> **Build status: all five missions are built** (20 questions, 100 points) (Predictable, Not Random: crash lab, 4 questions, 20 points; Chain of Survival: rescue scene and AED trainer, 5 questions, 25 points; Myth vs. Fact: a fictional feed and registry screen, 3 questions, 15 points; Home and School Safety: escape-plan editor, two fire runs and a first-aid bench, 4 questions, 20 points). Mission 5: Digital and Road Safety: phone-and-road scenes plus a ruler-drop test, 4 questions, 20 points. Each mission was checked in a headless browser. The live Google deployment has not been tested. Everything is built from your topic summary plus the Day 3 plan and Day 4 slides; read `docs/DISCREPANCIES.md` first.

Students get their hands-on CPR and AED hours outside this class. This test covers knowledge and decisions only.

## Static mode (no Apps Script) — the default now
`js/config.js` has `STATIC: true`. The page grades everything in the browser against the answer key in
`content/sealed-bank.json`, which is encrypted (AES-GCM) and opens only with the class code. Nothing is sent to Google:
at the end each student sees a results card with their **name, block, date and score** and takes a screenshot to turn in.

**One part at a time.** Matching, sorting, labeling and select-all questions are asked one part at a time, with feedback after each part. Yes/No and two-choice parts give 1 try, three choices give 2, four or more give 3. Credit per part is 100% / 85% / 75% / 0, and the parts share the question's points equally, so 5 of 6 parts right on the first try earns 5/6 of the points. The test is still 100 points.
- **Student link:** post `https://knutetimothybrewer-lab.github.io/walk-with-the-teacher/unit6-injury-prevention/#CLASSCODE`.
  With the code in the link, students only type their name and pick their block.
- Progress is saved in the student's browser, so a refresh or a closed tab resumes. Students should finish on the same computer.
- Teacher Mode, the Sheet and the Monitor are not used in static mode. To go back to Apps Script, set `STATIC: false`.
- Rebuild after changing the key or the code: `node tools/build-static.js` (needs `private/itembank.json`; `--new-code` makes a new code).
  If only the printable key is at hand: `node tools/bank-from-answerkey.js private/ANSWER_KEY.md` rebuilds `private/itembank.json`.
- **Change a question without `authoring/`** (the encrypted vault copy is older than the live test): edit the text in `content/items.json` and the key, hints and explanation in
  `private/itembank.json`, then run `node tools/sync-bank.js && node tools/build-static.js`. `"split": true` in `content/items.json` is what makes a question run one part at a time.
- Like any page that grades in the browser, this is a speed bump, not a vault: a student with the class code and the browser
  console could dig the key out.

## Try it now (no setup)
Open `index.html` through any static server, for example `node tools/dev-server.js` (practice set) or `node tools/dev-server.js --bank=live` (the real questions; needs the private files, see SECURITY.md). With `API_URL` empty in `js/config.js` the page runs **demo mode**: a practice set and its own pretend server. Nothing is recorded.

## Put it in front of students
Follow `docs/SETUP.md` (about 30 minutes): create the Sheet, paste `apps-script/Code.gs`, run the **Unit 6** menu steps, load the private question bank, deploy the web app, paste its URL into `js/config.js`, publish, and run **Test Connection**.

- **Student link** (after GitHub Pages is on and the branch is merged): `https://knutetimothybrewer-lab.github.io/walk-with-the-teacher/unit6-injury-prevention/`
- **Teacher link**: the same page. Type `HEALTH-TEACHER` into the class-code box, then your teacher password.
- Sign-in fields: first name, last name, class block (Block 1/2, 3/4, 8/9) and that block's class code.

## Documents
| File | What it is |
|---|---|
| `docs/BLUEPRINT.md` | The approved plan: missions, simulations, questions, points |
| `docs/DISCREPANCIES.md` | Conflicts and gaps in the source materials, and what was decided |
| `docs/SETUP.md` | Click-by-click deployment and day-of checklist |
| `docs/TEACHER_GUIDE.md` | Run the test, read the Sheet, reset a student, edit a question |
| `docs/SECURITY.md` | Exactly where the answer keys live, and what a student could still do |
| `docs/TESTING.md` | What was tested and what was not |

## Layout
```
index.html, css/, js/          student and teacher front end (vanilla ES modules, strict CSP, no build step)
js/parts.js                    the part runner: one part at a time, feedback after each (questions marked "split" in the content)
js/sims/                       one simulation per mission (crash.js + crash-physics.js; rescue.js + rescue-model.js; feed.js; home.js + home-model.js; road.js + road-model.js)
server/core.js                 ALL grading, sessions, timer and teacher logic (runs in Node, the browser demo and Apps Script)
server/gas/                    Google Sheets adapter
apps-script/Code.gs            GENERATED: paste into Apps Script (node tools/build-apps-script.js)
content/items.json             public question text (no answers); sources.json lists claims and their status
assets/                        SVG figures
authoring/ private/            NOT in git: question source with answers; generated key files
vault/                         encrypted backup of authoring/ (needs the passphrase)
tools/  tests/                 build, vault, secrets gate, dev server; unit, simulator, physics, end-to-end
```

## Commands
```
npm test                         unit + physics + Apps Script simulator tests (Node 20+, nothing to install)
node tests/e2e/run.js            end-to-end tests (needs Playwright and Chromium)
node tools/build-content.js      lint and build content (needs authoring/; restore with the vault)
node tools/build-apps-script.js  rebuild apps-script/Code.gs
node tools/check-secrets.js      run before every commit
```
