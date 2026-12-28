# Wildcats Wellness Quest: Small Choices, Whole Health

> **Dec 2026 (v3.0): one part at a time.** Every question is now a run of short parts. The student answers one, presses Check, sees right away if it is right (with a hint and another try if not), and goes on. Points are shared equally by the parts, so partial credit is exact. The storage version is `wwq-3.0`: work saved by an older version is left in the browser but never opened or re-scored, so a student who was halfway starts over.

> **Dec 2026 (v2.0):** realigned to the rebuilt Unit 1 days (1 Know Your Numbers, 2 Inside the Numbers, 3 Move More, 4 Exercise: Why It Works, 5 My Numbers Plan). Mission 1 now tests what each number measures and how habits move them; Mission 4 checks step, fat-burner and workout claims. No ordering questions.

An animated, walk-through **summative assessment** for a high school health unit. Students move around an illustrated Wildcat High campus with a guide (Pounce) and a fictional classmate (Jordan), investigate fictional situations, play a seven-day choices simulation, and show what they understand. It is scored automatically (**100 points, 0 teacher-graded**) and ends with an immediate results page and a downloadable report.

- Static HTML/CSS/JavaScript. **No server, accounts, API keys, paid services or build step.** Local relative paths only.
- Runs on Chromebooks (Chrome) from one student link on GitHub Pages.
- Saves in each student's own browser. **By default nothing is sent anywhere.** Optionally, results can be sent to **your Google Sheet** with a class code (see "Send results to a Google Sheet").
- Designed for about 45 to 50 minutes on the **short form** (the default for every fresh start; about 65 minutes on the original **full form**, which a device with a full-form record keeps). **90-minute hard limit** counted from when the student presses Start (`timeLimitMinutes` in `js/config.js`; 0 turns it off). A countdown shows in the top bar, and at zero an answer that is picked but not checked yet is checked, every finished part counts, the assessment locks, and anything unanswered earns 0. See "Two forms (short and full)" and "Timing, honestly" below.

> **Before using for grades:** set your teacher passcode ([docs/TEACHER_SETUP.md](docs/TEACHER_SETUP.md)), verify the clinical reference values ([docs/SOURCE_REGISTER.md](docs/SOURCE_REGISTER.md)), and run a short pilot on real Chromebooks ([docs/PILOT_CHECKLIST.md](docs/PILOT_CHECKLIST.md)). The six source decks/worksheet were not available when this was built, so slide numbers in the coverage matrix are unverified.

## What students do

| # | Mission (campus building) | Points | Experience |
|---|---|---|---|
| 0 | Welcome (front gate) | 0 | Pick an avatar, learn how parts and tries work, try an ungraded practice question |
| 1 | Inside the Numbers (Body Lab) | 12 | Match 10 situations, one at a time, to the health number they are mostly about (blood pressure, resting heart rate, blood sugar, cholesterol, sleep), Overlap Lab (one habit, many numbers; unscored), a habit-to-number mechanism item, then a **habit chain checkpoint** (unscored, full form only) |
| 2 | Know Your Numbers (nurse's office) | 16 | Fictional **adult** check-ups, reference panel, metric meanings, reading and follow-up judgments, lifestyle links, intake questions |
| 3 | Habit Workshop | 18 | Ratings analysis, habit-loop repair, strategies, SMART repair, SMART builder with a keyed compatibility matrix |
| 4 | Claim Check Lab | 18 | Fictional posts about step counts (10,000 myth vs. the 2025 7,000-step review), fat-burner pills and spot reduction, and workout intensity (talk test), with Author/Evidence/Purpose/Independent tabs, plus a checklist. Cases 4-5 (before/after photo, AI video) are full form only |
| 5 | STOP Crossroads | 14 | Two branching situations plus a structured justification, and a third **STOP situation about setting limits and speaking up** (unscored checkpoint) |
| 6 | Thousand Choices Simulator (dashboard) | 16 | Play Jordan's week (12 decisions, unscored), play **Maya's week** as a second pass with a different starting profile (6 decisions, unscored), a **compare-two-weeks checkpoint** (unscored), then five questions on fixed case weeks |
| 7 | Final Transfer (dashboard top floor) | 6 | A new integrated case: three decisions plus claim-evidence-reasoning, then a **second case with a SMART plan** (unscored checkpoint) and **My 7-day plan**, a guided self-check and plan card (unscored, no right answers) |

A mission opens once the work in the previous one is **finished**, whether or not it was correct. Low scores never trap a student.

**Unscored checkpoints.** The extra tasks added to reach about an hour are *required* (they count toward completion) but worth **0 points**, so the 100-point weights above never change. They run the same way as scored questions (one part at a time, a hint after a miss, an explanation at the end) and are listed in `docs/ANSWER_KEY.md`. They never send item-level data to your Sheet. To make any of them count toward the grade, that is a content decision (it needs points taken from, or added to, a mission); ask before editing the keys.

## Run it locally

Open `index.html` in Chrome (double-click works), or serve the folder:

```
cd wildcats-wellness-quest
python3 -m http.server 8000     # then visit http://localhost:8000/
```

## Deploy on GitHub Pages (beginner steps)

1. Put this folder in a GitHub repository (this repository already contains it as `wildcats-wellness-quest/`).
2. On GitHub: **Settings -> Pages**. Under "Build and deployment," set **Source: Deploy from a branch**, choose your branch (for example `main`) and folder **/ (root)**, then **Save**.
3. Wait a minute. Your site appears at `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`. The student link is the folder path:
   `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/wildcats-wellness-quest/`
4. Open the link in Chrome and walk through it once. All paths are relative, so it works under the repository subpath (tested).
5. *Alternative:* copy the **contents** of this folder into its own repository and publish from root; the link is then `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.

The answer keys are not on the public site: `js/data/`, `docs/ANSWER_KEY.md` and `docs/COVERAGE_MATRIX.md` are kept in the private repository and published only as the encrypted `content/sealed.json`.

### Send results to a Google Sheet (optional, about 10 minutes, once)
Full steps: [docs/TEACHER_SETUP.md](docs/TEACHER_SETUP.md) section 8. In short: make a Sheet, paste `apps-script/Code.gs` into **Extensions -> Apps Script**, run **Wildcats Quest -> 1. Set up tabs**, put your class codes on the **ClassCodes** tab, deploy as a **Web app** (Execute as: Me, Access: Anyone), then paste the `/exec` URL into `backend: { url: '...' }` in `js/teacher-config.js`. Students then enter a **class code** at the start, and their result is sent when they submit (with a "Try sending again" button if the network fails). The downloadable JSON file still works as a backup.

### Share the link and collect reports (without a Sheet)
Give students **one link**. Each student enters the alias or ID you assign, works, submits, then presses **Download results (JSON)** and gives you the file the way you collect work (for example upload to your LMS assignment). A printable page (**Print / Save as PDF**) is also provided. Nothing is submitted automatically; there is no cross-device sync.

## Static mode: class code + screenshot (how it runs now)

`js/teacher-config.js` sets `staticMode: true` and turns the Google Sheet backend off (the old Web app URL is kept in a comment there). Students:

1. Open the link and type their **first and last name**, choose their **block**, and type the **class code** you give them (or open a link that ends in `#CODE`, which fills the code in).
2. Do the quest. Grading happens in the browser; nothing is sent anywhere.
3. At the end, the results page shows a box with their name, block, date and score. They take a **screenshot** and turn it in.

The class code opens the encrypted question file (`content/sealed.json`); it is not stored here. To change it, edit `private/static-codes.json` (from the private repo) and run `node tools/seal.js`. The teacher passcode typed in the class-code box still opens teacher mode.

## Teacher setup in brief (full guide: [docs/TEACHER_SETUP.md](docs/TEACHER_SETUP.md))

1. **Set a passcode** with `teacher/passcode-setup.html` (or `node tools/make-passcode.js --write`) and paste the block into `js/teacher-config.js`. **No passcode is active by default**; "Teacher reset" stays disabled until you do this.
2. Optionally adjust settings in `js/teacher-config.js`:

| Setting | Default | Purpose |
|---|---|---|
| `attemptLimits` | `{ short: 2, complex: 3 }` | Most tries on one part (the first answer is try 1); `complex` may be 2 or 3. A part never has more tries than wrong choices: Yes/No = 1, three choices = 2 |
| `caps` | `[1, 0.9, 0.75]` | Share of a part's points for a right answer on try 1 / 2 / 3 (a teacher policy, not a research formula) |
| `timeLimitMinutes` | `90` | Hard limit from the moment the student presses Start; `0` = no limit |
| `timeGuidance` | 60 min target, 55-65 range, `extendedTime: false` | Pacing guidance only (the optional pacing line); does not change the limit |
| `extendedExploration` | `true` in `js/teacher-config.js` (default `false`) | Show optional unscored extras (the "all A / B / C" extremes in Jordan's week) |
| `motion` | `auto` | Follow device reduced-motion, or force on/off |
| `letterGrades` | disabled | Optional letter grade (boundaries use the unrounded total) |
| `assessmentVersion` | `wwq-3.0` | Part of browser-storage keys; change only between class sets (see setup guide) |

## Teacher mode (click through without answering)

**Teacher reset** (footer) -> enter your teacher passcode -> **Open teacher mode**. All missions open, and a bar offers **Fill this step / Fill this mission / Fill everything and review** so you can see every screen, the Review page and the Results page. It runs only in that tab, never touches a student's saved record and sends nothing to the Sheet. See [docs/TEACHER_SETUP.md](docs/TEACHER_SETUP.md).

## Scoring and attempts

- **One part at a time.** Each question is split into single decisions: a multi-part question has one part per blank, dropdown or reason, a "pick two" question asks for one, then the other, and a checklist asks one Yes/No question at a time. After Check the student sees "Right.", or "Not yet." with a hint and the tries left, or the answer when the tries run out. Finished parts are locked and can be looked back at. The explanation shows after the last part.
- **Points.** The parts of a question share its points equally. A part earns 100% / 90% / 75% for a right answer on try 1 / 2 / 3, and 0 when its tries run out. Getting 5 of 6 parts right on the first try earns 5/6 of the points. Only the final total is rounded (shown to one decimal; letter boundaries use the unrounded total).
- **Tries.** Short matching and concept questions allow **2** tries a part, complex ones **3**, but never more than the number of wrong choices (Yes/No = 1 try, three choices = 2). Blank or repeated answers never use a try.
- **Near misses.** An answer that used to earn half credit (such as rating a Not Credible post "Questionable") now gets "Not yet. You are close." and another try. It earns nothing by itself.
- **Parts that build on each other** (SMART builder, claim and evidence) carry the right answer forward: if a student loses part 1, the answer shown is used for part 2.
- Three displays: **completion** (required work finished, independent of correctness), **first-try evidence** (points from parts right on the first try, kept separately in the report), and the **assessment score** (all 100 auto-scored points).
- Every question is scored from explicit keys and compatibility matrices (`docs/ANSWER_KEY.md`). Optional written reflections are **never graded**, never required, and included in the report only if the student ticks to share.
- Optional practice after submission is unlimited, separate, and cannot change the grade.

## One session, final submission and teacher reset

Students can pause and resume one session (autosave; a reload comes back to the same part and never gives a try back). Final submission requires every part of every required question to be done, a warning acknowledgement and a confirmation. It then locks the session, shows the full grade page immediately, and creates a submitted marker. Reload always reopens the read-only report. Only the passcode-protected **Teacher reset** (footer link) clears a device and starts a new, labeled session for the next student.

## Honest technical limits

**This is a static-page classroom restriction, not guaranteed one attempt per student.**

- Clearing browser data, using another browser/device or private window, or editing the code bypasses the lock and the try limits.
- Answer keys, scoring, grades, timestamps and the passcode check all run in the browser and can be inspected or altered by a technically capable user.
- The passcode verifier is **salted and iterated SHA-256** and the passcode is never stored or exported, but **hashing does not make a client-side app secure**; anyone who can open developer tools can change the verifier or the logic. The cooldown after wrong entries is an interface deterrent, not security enforcement.
- A typed alias is not verified identity. A teacher-authorized reset note in a report is recorded locally and is not independently verified.
- A secure identity-based attempt limit needs authenticated accounts and server-side records, which are outside this project's default scope. No backend was added.
- Treat the downloaded JSON like any student submission: it is a record the student hands in, not a tamper-proof certificate.

## Privacy

No accounts or analytics. By default there are **no network calls**; only if you set `backend.url` does the page contact your own Apps Script (class-code check at the start, one result at submission). What is sent: alias/ID, period, class code, scores, and per-question points and tries used. Never reflections, never raw answers. Students enter only an alias/ID and optional period (plus the class code when the Sheet backend is on). No medical history or personal health measurements are collected: all health data is fictional. Text is rendered safely (no HTML injection) and imported files are validated and recomputed.

## Accessibility

Fully keyboard operable (a keyboard-only run through all seven missions is tested), Enter checks an answer and moves on, focus goes to the feedback or the next question, visible focus, semantic controls, WCAG AA text contrast (checked), color never the only cue, charts have text and table equivalents, text size options, an animation toggle plus support for the device's reduced-motion setting, no flashing, no audio, no reflex-speed tasks. Real screen-reader and Chromebook testing is part of the pilot.

## Two forms (short and full)

| | Short form (default) | Full form |
|---|---|---|
| Graded items / points | 40 / 100 | 49 / 100 |
| Estimated time (typical reader) | about 51 min | about 65 min |
| Storage version | `wwq-3.0-short` | `wwq-3.0` |

The short form removes four situations (Mission 1), two check-up questions (Mission 2), two media cases (Mission 4), one simulator question (`m6.pm1`), Maya's unscored second week and its comparison checkpoint, and two unscored checkpoints (the ripple chain and STOP situation C), then re-weights points so the total is still exactly 100. Nothing is deleted from the data files. The full list is in `js/data/short-form.js`.

**Saved work is never touched.** A device that already holds a full-form record of this version (active, submitted, history or an unsent upload) keeps the full form. Records from older versions stay in the browser but are not opened. Every fresh start gets the short form and saves under its own key, so the two can never overwrite each other. Set `roster` in `js/teacher-config.js` to change this: `'auto'` (default), `'long'` (everyone gets the full form) or `'short'` (everyone gets the short form; an old record stays in the browser but is not shown). `node tools/pacing.js --short` estimates the short form. `node tests/short-form.js` checks this.

Two things to know: a teacher reset on a device that holds a full-form record starts the next attempt on the full form (clear that device's site data, or set `roster: 'short'`, to move it to the short form); and the Sheet will hold some students' results out of the same 100 points but from different forms (item ids and points differ for the items that changed, so the Detail and Reteach tabs mix them).

## Timing, honestly

The figures below were estimated for the older all-at-once version of the **full form**; the short form is about 11 minutes shorter (44 min typical, `node tools/pacing.js --short`). The estimate from word counts and selection counts is about **48 minutes for fast readers (280 wpm), 56 for typical readers (220 wpm) and 65-70 for slower readers (180-160 wpm)** ([docs/TEST_REPORT.md](docs/TEST_REPORT.md), `node tools/pacing.js`). This is **not a validated student duration**. The 90-minute hard limit still leaves room, but it is tighter for slower readers now, so pilot it; plan the period with your pilot data and consider the extended-time setting.

## Folder map

```
index.html              student entry point
css/                    design tokens, layout, motion, print
js/config.js            default configuration (do not edit)
js/teacher-config.js    YOUR settings and passcode verifier (edit this)
js/policy.js            parts, tries and the deterministic scoring engine
js/items-ui.js          the part runner (one part on screen, feedback, look back)
js/sim.js               Thousand Choices model (weights preserved)
js/data/                PRIVATE (git-ignored): mission items, keys, case weeks, examples
content/sealed.json     js/data encrypted with the class code; rebuild with tools/seal.js
js/store-core.js        state, autosave, one-session lock, import/export, passcode, reset
js/report-core.js       report builder (completion / first try / score)
js/art.js, vis.js, ...  illustrations, charts, UI
teacher/passcode-setup.html   browser passcode utility
tools/                  make-passcode.js, gen-docs.js (keys + coverage), pacing.js
tests/                  automated suites (run-all.js)
docs/                   answer key, coverage matrix, source register, content notes,
                        teacher setup, pilot checklist, test report
```

## Tests and regenerating teacher materials

```
NODE_PATH=$(npm root -g) node tests/run-all.js     # every suite (browser suites need Playwright + Chromium)
node tests/run-all.js --no-browser                  # Node suites, including the real page in jsdom (JSDOM_PATH if it is not installed here)
node tools/gen-docs.js                              # regenerate docs/ANSWER_KEY.md and docs/COVERAGE_MATRIX.md
node tools/pacing.js                                # pacing estimate
```

Always re-run the tests and regenerate the docs after editing content.

## Further documentation

- [Teacher setup](docs/TEACHER_SETUP.md)
- [Source register](docs/SOURCE_REGISTER.md) &middot; [Content notes](docs/CONTENT_NOTES.md) &middot; [Test report](docs/TEST_REPORT.md) &middot; [Pilot checklist](docs/PILOT_CHECKLIST.md)

All people, posts, products, studies and numbers in the assessment are fictional teaching examples and are labeled as such. Reference values are general adult examples for education, not medical advice.
