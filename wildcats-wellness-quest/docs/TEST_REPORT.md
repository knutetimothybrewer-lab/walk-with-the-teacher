# Test report, attempt-policy verification, cognitive-demand audit and pacing estimate

**Read this first.** Everything in section 1-5 is **actually tested behavior** (automated, run in the build environment). Section 6 lists what is **assumption** and needs a classroom pilot. No classroom pilot has been run, and **no student duration has been measured.**

Environment: Node 22, Playwright 1.56 with Chromium 1194 (Linux), viewports 1366x768, 1280x720, 1024x700 and 390x780. Not tested on physical Chromebooks, other browsers, touch hardware or a real screen reader.

Run everything: `NODE_PATH=$(npm root -g) node tests/run-all.js` (Playwright and Chromium required for the browser suites; `--no-browser` runs the Node suites only).

> **v3.0 (Dec 28, 2026), one part at a time.** The five Node suites below pass. The browser suites were rewritten for the new screens but **have not been run since the change** (no browser in that build environment), so layout, real-browser keyboard use, contrast and printing still need a run or a manual look.

## 1. Automated suites

| Suite | Last run | What it proves |
|---|---|---|
| `tests/content-tests.js` | v3.0, 5,381 pass | Blueprint = 100 pts; 49 items; every part of every version has a right and a wrong answer, whichever accepted answer led to it; every part is one stand-alone question with a hint; demand mix 25/55/20; simulation model |
| `tests/store-tests.js` | v3.0, 63 pass | Save/resume, one-session lock, impossible or tampered records refused, old-version records refused, backups cannot give tries back, passcode cooldown, teacher reset, storage failure |
| `tests/sync-tests.js` | v3.0, 46 pass | Optional Google Sheet payload and script still work together |
| `tests/parts-tests.js` | v3.0, 1,404 pass | Perfect run = exactly 100 on both forms; all lost = 0; random mixed runs match the hand-worked credit; tries rule; locked parts; 414 save-and-restore comparisons; no answers or codes in public files; the sealed bank opens with the class code only |
| `tests/parts-page.js` | v3.0, 39 pass | The real page in jsdom: class code, miss then right, lost Yes/No part, reload partway, finish, exact score on the screenshot box, time limit, 407 screens checked for duplicate ids, labels and headings |
| `tests/short-form.js` | Node half passes; browser half not run | Short and full forms, old-version records left alone |
| `tests/e2e*.js`, `a11y.js`, `print-and-tools.js`, `storage-fail.js`, `subpath-and-network.js` | not run on v3.0 | Full runs with real clicks and with the keyboard only, contrast, layout at 4 sizes, print, network |

## 2. Parts and tries (tested)

| Requirement | Result |
|---|---|
| One part on screen; later parts not on the page | Tested in jsdom on every step |
| Right on try 1 / 2 / 3 | 100% / 90% / 75% of the part; out of tries = 0 |
| Yes/No = 1 try, three choices = 2, more choices = the normal limit | Tested on every part; with several accepted answers, tries never exceed the wrong choices |
| 5 of 6 parts right on the first try | Exactly 5/6 of the points; nothing is rounded before the final total |
| Blank, unknown or repeated answers | Never use a try |
| Finished parts | Locked; can be looked back at |
| Refresh, import, avatar change | Never give a try back |
| Hints | Shown after a miss; the answer only appears when the part is finished |
| Time limit | An answer that is picked but not checked is checked; finished parts keep their points |

## 3. Final submission, lock, import and reset (tested)

- Exact warning shown: "Submitting locks your assessment. You will not be able to change answers or start over without a teacher reset."
- Submit is disabled until every part of every required item is done and the acknowledgement box is ticked; a confirmation dialog follows; a double-click produces exactly one submitted marker.
- Reload opens the locked read-only report; removing the active record still shows the locked report (the submitted marker wins); a new alias cannot bypass it.
- Malformed JSON, wrong format, wrong schema, invalid responses, impossible tries and tampered points are rejected or recomputed from the key, with a "your current work was not changed" message.
- An older backup merges monotonically (tries used can only rise). A record from a different session cannot replace work in progress. Any import is blocked while a submitted marker exists unless it is the same final record.
- Teacher reset: wrong passcodes change nothing; cooldown after 3 wrong entries; the correct passcode is also refused during cooldown; export-first prompt; explicit confirmation; new session ID labeled teacher-authorized (local, unverified); previous student data not in the next export; passcode never stored. With no passcode configured the control refuses (no default like 1234).

## 4. Simulation verification (tested)

- All-A week = +245, all-B = 0, all-C = -245; daily max 35; domain weekly maxima 56/49/49/56/35.
- Editing one cell recalculates daily, domain and running totals correctly; a mixed week is internally consistent (sum of days = sum of domains).
- Greatest-day ties return every tied day (positive and negative); all-neutral weakest-domain tie handled; the three case weeks have unique greatest day, unique weakest domain (margin > 4 percentage points) and a unique top category on the greatest day.
- Jordan's week intentionally has a lowest **raw** domain (Mental) different from the weakest **normalized** domain (Environmental). Maya's week has a positive total that hides a weak domain.
- Jordan's 12 decisions cover all five domains and use 12 distinct cells (no double counting). Revision effects are computed from category weights.

## 5. Guessing resistance and cognitive demand

- Random answers, full form, first tries only: mean 29.4 / 100. Random answers using **every try** (400 simulated students): mean 59.8, 95th percentile 65.7, maximum 70.8. This floor is **higher than before v3.0** (mean 48.5, maximum 59.1), because a second try is now on the same question with one choice already ruled out, instead of on a new question. Treat scores around 60 as possible by guessing.
- Demand mix (points): foundational 25, application in context 55, analysis/evaluation/construction 20; knowledge used in context = 75 (target at least 70). Per-item table: `docs/COVERAGE_MATRIX.md`.

## 6. Pacing estimate (design estimate, NOT a measured duration)

> For v3.0, `node tools/pacing.js` estimates about **51 minutes** for the short form and **65** for the full form at 220 words per minute (it now counts one Check per part). The table below is the older all-at-once estimate.

`node tools/pacing.js` counts the words a student reads in the primary variants, the number of selections, and applies stated assumptions.

| Mission | Words (primary path) | Selections | Est. min (220 wpm, 5 s/selection, 20% retry re-reading) | Blueprint target |
|---|---|---|---|---|
| 0 Launch | 284 | 2 | 1.6 | 2 |
| 1 Whole-Health Hub | 506 | 15 | 4.2 | 4 |
| 2 Know Your Numbers | 862 | 16 | 6.5 | 5 |
| 3 Habit Workshop | 762 | 18 | 6.4 | 5 |
| 4 Media Lab | 776 | 16 | 6.5 | 5 |
| 5 STOP Crossroads | 718 | 12 | 5.3 | 4 |
| 6 Thousand Choices | 1,238 | 28 | 9.7 | 7 |
| 7 Final Transfer | 527 | 6 | 3.6 | 4 |
| **Total** | | | **43.9** | 36 |

Sensitivity: fast readers (260 wpm, 4 s/selection, 10% retry text) about **35 min**; no retries at 220 wpm about **40 min**; slower readers (180 wpm, 6 s, 30% retries) about **56 min**.

**Honest conclusion.** The structure (about 120 required selections, 100 scored points) puts a typical student near the **upper end of, or modestly above, the 30-40-minute design range** (about 40-44 minutes in this model), with fast readers near the 36-minute target and slower readers needing roughly an hour. Because of this, the app never enforces time, offers extended-time guidance (`timeGuidance.extendedTime`), and the pilot checklist lists the first items to shorten. **Do not treat 36 minutes as validated.** The model also assumes students read every option; real skimming would shorten it, and difficulty with the reasoning items would lengthen it.

## 7. Issues found and fixed during testing (for transparency)

1. Content was first authored at about 59-68 estimated minutes; after a concision pass the estimate fell to about 44. (Pacing, section 6, remains the main open risk.)
2. Practice retry state was lost on refresh (fixed; refresh keeps the retry variant).
3. Item points showed 3.75 as "3.8"; per-item points now show up to two decimals (only totals round to one).
4. A null entry in dialog content crashed the import-error dialog; fixed.
5. Print: score cards vanished (entrance animation restarted at opacity 0) and collapsed sections stayed collapsed; both fixed, and counters are set to final values before printing.
6. Heading levels skipped (h1 -> h3); fixed. A small footer control was under 32 px tall; fixed.
7. Narrow-phone overflow in the sticky action bar and tab strip; fixed (tabs scroll inside their own container).

## 8. Known limitations and what still needs a human

- **Source decks and the worksheet were not supplied**: slide numbers are unverified (docs/COVERAGE_MATRIX.md).
- **Primary clinical/research sources could not be re-fetched** in the build environment (docs/SOURCE_REGISTER.md); numeric reference values need teacher verification.
- **No classroom pilot** has been performed; difficulty calibration, reading load and timing are unvalidated.
- Tested on desktop Chromium emulation only. Real Chromebook performance (animation smoothness, touchscreens, school-managed profiles that block storage) needs the pilot.
- No assistive-technology testing with a real screen reader; only structural/ARIA and keyboard checks were automated.
- The one-session lock, answer keys, grades, timestamps and passcode check are client-side. A technically capable student can bypass or alter them (README, "Honest technical limits"). A secure identity-based limit needs authenticated accounts and server-side records, which are outside this project's scope.
- No audio is used, so no captions or transcripts are needed.
