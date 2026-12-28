# The Wildcat Wellness Trail — Mental Health Unit Summative Assessment

An animated, game-like, **self-grading** assessment for a high school (grade 10) Health unit on mental health. Students enter a class code and their name, then "walk a trail from storm to sunrise" through 10 short stations. The sky gets brighter as they go. It grades itself (questions with several parts are answered one part at a time with feedback right away; up to 2 attempts, decreasing credit), shows a final score page, and (optionally) sends results to **your** Google Sheet, including a "Reteach" tab that tells you what to teach again.

* Static website: no accounts, no ads, no trackers. Works on Chromebooks (Chrome), phones and tablets.
* About **58 minutes** for a typical student on the short form that ships by default (an estimate, not a pilot; see `TIMING.md`; the full set is about 72 minutes, and you get it back by emptying `disabledItems` in `config.js`). A 90-minute limit is enforced (`timeLimitMinutes` in `config.js`; 0 turns it off); the work so far is submitted automatically at zero.
* **86 questions (69 scored, 97 points, plus 17 unscored checkpoints)**, across 10 stations (+ a welcome screen and a final screen). Checkpoints are required for completion but worth 0 points, are practice with the same hints and retries, and are never sent to your Sheet. To make one count, give it `points:` and rebalance (see `GRADING.md`).
* Safe-messaging approach for a sensitive topic; "Need help? / Take a break" button on every screen; skip any scenario for full credit.

> **Read first:** `DISCREPANCIES.md` (a short list of things to confirm against your slides) and `ROLLOUT.md` (counselor email, pilot plan, day-of checklist).

---

## 1. What students do

| # | Station | Moves |
|---|---|---|
| 0 | Welcome | Content note, privacy note, class code + name + period, how scoring works |
| 1 | Mental Health Basics | Place scenarios on the 4-zone continuum |
| 2 | Risk, Protection & Resilience | Sort risk/protective factors, acute/chronic stressors, resilience building blocks |
| 3 | Connectedness & the Data | CDC reading, interactive YRBS trend chart, "supports / doesn't support / can't tell" |
| 4 | Stress & the Brain | Animated pathway explorer, gas/brake parts, Recovery Dial, stress-over-time chart, coping loop, 3 practice situations |
| 5 | Patterns, Not Labels | D.I.I.S. match, Pattern Match vignettes, "most useful clue", two D.I.I.S. Detective cases |
| 6 | Phones, Teens & Evidence | Timeline questions, Pew/CDC reading, correlation vs. causation, third-variable animation |
| 7 | Red Flags & Safety | Red Flags Radar, safety overrides uncertainty, what to do (orange accents only here) |
| 8 | Be a Bridge | Listen → Validate → Ask → Connect, two chat scenes with a trust meter (one with a safety moment), language swap |
| 9 | Who Can Help? | Circle of Support, Navigator, Barrier Buster, WSCC |
| 10 | Capstone: Infographic Studio | Build a mini-infographic section by section, then an accuracy-check error hunt |
| 11 | Final score | Animated score, per-station bars, strongest area, completion code, calm "Your next step" card (last thing students see) |

The Capstone **assesses the infographic project's content and criteria; it does not replace the Canva project.** To remove it: `capstone: { enabled: false }` in `config.js`.

## 2. Run it on your computer

```
cd health-summative
npm install        # only needed for the tests; the app itself has no dependencies
npm start          # then open http://localhost:8080/
```

Any static web server works (for example `python3 -m http.server 8080`). The page must be served over `http://` or `https://` (double-clicking `index.html` will not work, because browsers block JavaScript modules from `file://`).

## 3. Where things live

```
index.html            the page (also holds the always-available Help / Take a break dialog)
config.js             THE FILE YOU EDIT: class codes, school name, credit values, backend URL, accommodations
content/sealed.json   all questions, encrypted with the class code. The readable files (s1.js … s10.js, index.js,
                      sources.js, README.md) are in the private repo: health-summative-private/content
js/                   the app (you should not need to touch this)
css/  assets/fonts/   styling and self-hosted fonts (no Google Fonts call)
apps-script/Code.gs   the Google Sheet backend
tests/  tools/        automated tests; seal.js (publishes the questions), timing and content-map generators
```

## Static mode: class code + screenshot (how it runs now)

`config.js` sets `staticMode: true` and `backend.url: ''` (the old Web app URL is kept in a comment there). Students type their name, period and the **class code** you give them (or open a link that ends in `#CODE`, which fills the code in and hides that box). The trail grades in the browser and sends nothing. The final screen shows a box with their name, period, date and score; they take a **screenshot** and turn it in.

The class code is not stored here. To change it, edit `private/static-codes.json` (copy it from the private repo) and run `npm run build`. Sections 6–7 below describe the optional Google Sheet backend, which is now off.

## 4. Change the basics (`config.js`)

* **Class code:** it opens the encrypted question file, so it is not in `config.js` (see “Static mode” above). Not case-sensitive.
* **Names:** `appTitle`, `schoolName`, `mascot`, `unitName`, `teacherName`.
* **Credit by attempt:** `attemptCredit: [1.0, 0.5]` and `maxAttempts: 2` (right on try 1 = 100%, right on try 2 = 50%). A part with only two choices always gets 1 try. To go back to three tries use `[1.0, 0.9, 0.75]` and `maxAttempts: 3`.
* **Points:** `pointsBySubparts`; **remove questions:** `disabledItems: ['s5-04']`.
* **Accommodations and retakes:** `studentOverrides` (see below).

### Edit a question
Copy `health-summative-private/content/` from the private repo into `content/` (git ignores it here), open the station file and change the text. Every question has a prompt, options, a hint, and an explanation. `content/README.md` has a one-page guide and an example of each question type. After editing, run `npm test` (checks nothing is broken) and `npm run timing` / `npm run map` to refresh `TIMING.md` and `CONTENT-MAP.md`, then `npm run build` to publish. Commit only `content/sealed.json` here, and copy the readable files back to the private repo.

### Per-student settings and retakes
```js
studentOverrides: {
  'sam rivera|3': { extendedTime: true, readAloud: true, largeText: true, reducedMotion: true },
  'jo kim|5':     { retakeAllowed: true },
},
```
Key = first and last name in lower case, a `|`, then the period. `extendedTime` hides all time messaging; `readAloud` starts Listen buttons on; `largeText` and `reducedMotion` do what they say.

## 5. Put it online (free)

**GitHub Pages (this repository):**
1. On GitHub, open the repository → **Settings** → **Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, pick your branch (for example `main`) and the folder **/ (root)**, then **Save**.
3. After a minute your students' link is `https://YOUR-USER.github.io/YOUR-REPO/health-summative/`. Open it on a Chromebook and do one walk-through.

## 6. Send results to your Google Sheet (about 10 minutes, once)

1. Create a new Google Sheet (in your own account). Name it "Wildcat Trail Results".
2. **Extensions → Apps Script.** Delete the sample code. Open `apps-script/Code.gs`, copy **all** of it, and paste it in. Click the disk icon (Save).
3. Reload the Sheet. A new menu **Wildcat Trail** appears. Choose **Wildcat Trail → 1. Set up tabs (first time)** and approve the permissions it asks for (it only touches this Sheet).
4. Open the **ClassCodes** tab and replace the sample codes with your own (one per row).
5. **Wildcat Trail → 2. Set teacher passcode** and choose one.
6. Back in the Apps Script editor click **Deploy → New deployment → ⚙ Web app**. Set **Execute as: Me** and **Who has access: Anyone**. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
7. Paste that URL into `config.js` as `backend.url`. Commit and publish.
8. **Test it:** open the student link, enter one of your codes and a fake name, finish a shortened run (or temporarily set `disabledItems` to leave a few questions), and check that a row appears on the **Summary** tab.

If your school's Google domain blocks "Anyone," deploy from a personal Google account instead. Students are not asked to sign in to anything.

**With a backend turned on, the class code is checked on the server** (the codes live in your Sheet, not in the web page), duplicate final records are blocked, and you can reset a student.

### Tabs in the Sheet
| Tab | What it shows |
|---|---|
| **Summary** | One row per student: percent, points, time, skips, help-button opens, completion code, per-station % and per-topic % |
| **Detail** | One row per student per question: attempts, first-attempt correct, skipped, the wrong answer chosen first |
| **Items** | Item difficulty: % correct on attempt 1 (live formulas), average attempts, most common wrong answer |
| **Reteach** | Topics and stations ranked by class-wide first-attempt miss rate; the 10 most-missed questions with the most common wrong answer; questions under 40% correct on attempt 1 flagged "Possibly a bad question: review" (needs at least 3 answers) |
| **Class** | Class average, median, high/low, average time, by-period table (formulas) |
| **Gradebook** | Last, First, Period, Percent (formula). **File → Download → CSV** to import into your gradebook |
| **Archive** | Rows moved here when you reset a student |
| **Class - &lt;code&gt;** | One tab per class code on **ClassCodes** (for example `Class - TRAIL1`): only that class's students, sorted by last name, with a class-average row. Rebuilt after every submission and reset; **Wildcat Trail → Rebuild Items, Reteach and class tabs** rebuilds on demand. **Summary** stays the master list. |

### Reset a student (retake or absence make-up)
Any one of these, no code needed: **Wildcat Trail → Reset one student** in the Sheet. Their old row is saved on **Archive**. The student then enters the same name, period and code and starts fresh with a **new shuffle**. (If the student is on the same Chromebook, nothing else is needed. If you are not using a backend, add `retakeAllowed: true` for them in `config.js`.)

## 7. If the network fails

The student **always** sees their score and completion code. The page says "Your score may not have been sent yet. Show your teacher this code," keeps retrying (and has a "Try sending again" button), and the result waits in the browser until it is sent. Progress itself is saved on the device after every answer, so a refresh or a Chromebook hiccup never loses work.

## 8. What is collected (privacy)

First name, last name or initial, class period, the class code, scores, per-question attempts, which wrong answer was chosen first (a multiple-choice option, never free text), counts of skips and help-button opens, and total time. **No free-text answers. No questions about students' own mental health. No third-party analytics, ads, fonts or scripts.** Skipped scenarios are logged only as "skipped." Please confirm this fits your district's data-privacy policy (FERPA applies to student education records; COPPA does not apply at this age, but check district rules).

## 9. Honest limits

* **The class code protects the questions, not the grading.** Nobody can read a question without the code, but a student who has it can still find answers with developer tools.
* **Grading happens in the student's browser**, and the answer key is in the page's JavaScript (not in the visible page, but a determined student can find it with developer tools). That is typical for a classroom tool. For high-stakes use, the upgrade path is to move `grade()` into `Code.gs` (the app already sends a response object per attempt, so this is a contained change). Per-student shuffling and the completion-code check reduce casual copying.
* The completion code is a hash for spot-checking screenshots, not tamper-proof.
* Estimated time is a model until you pilot it (see `ROLLOUT.md`).

## 10. Safety and accessibility built in

* **Safe messaging** (AFSP / SAMHSA / reportingonsuicide.org): no methods, means, graphic detail or romanticized depictions; red-flag content is about recognizing signs and getting an adult.
* **No diagnosing language**: patterns and D.I.I.S. only; the only place condition names appear is the "Patterns, Not Labels" match, which is labeled as matching clues, not people.
* **Help / Take a break** on every screen: 988 (call or text), Crisis Text Line (text HOME to 741741), 911, and "talk to a trusted adult at school or at home." It is static content and works offline.
* **Skip** on sensitive questions and both conversation scenes (full credit, logged only as "skipped").
* Keyboard operable everywhere (no dragging), screen-reader live regions, visible focus, never color alone (every state has an icon and hidden text), text size and dyslexia-friendly font options, `prefers-reduced-motion` respected, optional read-aloud (browser voice, no network). Red and orange appear **only** on the Red Flags station and the Help dialog.

## 10b. How the questions are protected (Dec 2026)

This repository is public, so no question, answer or answer key is stored here in readable form. The whole question file is published only as `content/sealed.json`, encrypted with the class code. The page asks for the class code (or takes it from a link that ends in `#CODE`), opens the file, and remembers the code on that device, so a refresh or a saved attempt keeps working. See `test-gate/gate.js`.

* There is no teacher preview on the student page. To see every question with its answer, use the answer key in the Unit's private Drive folder, or take the test in a private window.
* *Settings > Teacher reset* with the teacher code (in the Drive START HERE doc) wipes the attempt on that device. It opens no answers.
* Honest limit: a student who already has the class code can still dig answers out with developer tools, and older copies of some questions remain in this repository's history. Those questions were reworded or replaced in Dec 2026.

## 11. Testing and tools

```
npm test             # 41 unit tests: scoring, parts, saved progress, shuffling, completion code, Apps Script logic (mocked),
                     # the sealed file, and the real page in jsdom (skipped without jsdom: JSDOM=/path/to/node_modules/jsdom npm test)
npm run test:e2e     # real Chromium: wrong code, full mixed run vs. independently computed score, refresh-resume,
                     # offline retry, duplicate/reset, keyboard-only, reduced motion, 360x640 phone and Chromebook sizes
npm run timing       # TIMING.md        npm run map   # CONTENT-MAP.md        npm run build  # content/sealed.json
```
`QA-REPORT.md` has the results of the final audit run.

## 12. Choices I made that you may want to review

See `DISCREPANCIES.md` for the full list. The short version: zone names (Healthy / Struggling / Injured / Ill), which "how to help" sequence to teach, statistics I could not fully verify directly, 64 questions instead of 70–85 so the time fits, and the slide-number gap (your six source files were not available to read).
