# SIGNAL: Substance Use Summative (Grade 10 Health)

> **Static mode (since 2026-12-11).** No Apps Script and no Google Sheet: the page grades in the student's browser and, at the end, shows a results card (name, block, date, score) that the student screenshots and turns in. Students type the class code to begin, or open a link with it built in (`.../#CODE`). The code is stored only as a hash in `js/config.js`; the code itself is in `private/static-codes.json` (git-ignored) and the teacher's Drive. To change it, put the new code's hash in `js/config.js` (see the comment there). To reconnect the Sheet, put the old web app URL back in `backendUrl` (it is in a comment in `js/config.js`). The sections below about the Sheet describe that optional setup.


An immersive, self-grading digital summative. Students move through eight "missions" (brain science, nicotine and vaping, alcohol, other substances, overdose response, social pressure, evidence evaluation, and a final synthesis case). Each mission looks and behaves differently, and the work is mostly interpreting evidence and making decisions rather than recalling facts.

* **100 points per student**, about **52 minutes** on the short form that ships by default (see `teacher-private/BLUEPRINT.md` for the item-by-item time estimate). Dec 17, 2026: realigned with the rebuilt Unit 4 lessons (Days 1–5): new questions on loss of control (beh4), the age-crime curve (b-age), why companies target teens (n-value), tolerance and BAC (a-tol), alcohol marketing (a-mkt), cannabis claims (cs-claims) and uneven fentanyl mixing (o-batch); vaping data updated to 2025. Mission 6 is now “See Through the Influence” (Day 6 rebuild): algorithms, follow the money, FTC disclosure, decoding a post, lateral reading and the 5 questions replace the refusal builders and Simulation D (archived in the private `authoring/archive/`). The short form leaves out 12 questions listed in `authoring/short.js` and re-weights the rest to 100 points; nothing is deleted. `node tools/build.js --full` rebuilds every question (about 63 minutes; since the Dec 2026 additions it no longer totals 100 points, so use it only for practice).
* **One question at a time** (Dec 28, 2026): sorting, matching and select-all questions are asked as a run of single questions ("Part 2 of 6") with feedback after each one. Each part earns its own share of the points.
* **Up to three tries**: 100% / 85% / 75% / 0. A part with 2 choices has 1 try, a part with 3 choices has 2. See `docs/SCORING.md`.
* **Five simulations**: reaction time, an alcohol BAC model, an overdose response scene, a branching social-pressure conversation, and an Evidence Lab.
* **Static website** (HTML, CSS, vanilla JavaScript; no framework, no build step needed to run it, no external requests, no trackers). Works on Chromebooks (Chrome) and tablets.
* **Results go to your Google Sheet** through a Google Apps Script web app (summary tab, question-level tab, analytics tab) and a teacher dashboard.

> **Read first:** [`docs/DISCREPANCIES.md`](docs/DISCREPANCIES.md). The unit's slides and handouts were **not** available when this was built, so the content map follows the unit outline in the assignment brief. Check the items against what you actually taught before using it for a grade.

## Quick start

```bash
cd substance-use-summative
npm run serve            # then open http://localhost:8080/   (any static server works; file:// does not)
npm test                 # unit + backend tests (Node 18+)
node tests/e2e/run.mjs   # full browser playthrough (needs Playwright)
```

The practice code DEMO2026 is turned off on the published page (`demoCodeHash: ''` in `js/config.js`, Dec 12, 2026). Only the real class code (kept in git-ignored `private/static-codes.json`) opens the test. The browser tests switch DEMO2026 back on just for themselves through `tools/serve.js`.

## What you edit

| Want to... | Edit |
|---|---|
| Set the results backend URL, class-code hashes, school/teacher name | `js/config.js` |
| Add/remove class codes (with a backend) | the **Config** tab of your Google Sheet |
| Change a question | `authoring/m*.js`, then `npm run build` |
| Change how a question is split into parts | `authoring/parts.js`, then `npm run build` |

## Folder map

```
index.html            student entry point
css/                  design tokens, layout, item styles, mission environments and simulations
js/                   app, engine, scoring, items, simulations, charts, visuals, backend transport
content/sealed.json   GENERATED: the whole question file, encrypted with the class code
authoring/            SOURCE OF TRUTH: every question WITH its answer (private repo only)
google-apps-script/   Code.gs (backend) and KeyData.gs (GENERATED scoring key for the server)
teacher/              teacher dashboard page (not linked from the student screens). The same dashboard opens inside the app: type the teacher code in the Class code box, then the TEACHER_PASSCODE
teacher-private/      GENERATED: BLUEPRINT.md, QUESTION_BANK.md (contain the answer key)
tools/                build, release, hash, serve
tests/                unit tests, Apps Script mock tests, browser tests
docs/                 setup guides, scoring, security, testing checklist, troubleshooting, sources
```

## Protecting the answer key (important)

Since Dec 2026, `authoring/`, `teacher-private/` and `google-apps-script/KeyData.gs` are **not in this public repo**. They live in the private `health-tickets-private` repo under `substance-use-summative-private/`, and they are git-ignored here. To edit questions, rebuild, or run the tests, copy `authoring/` from the private repo into this folder first (see that folder's README). Only commit `content/public.js` and docs here. Older copies of these files are still in this repo's git history, so treat the questions as known and change the class code each term. More details: [`docs/SECURITY_AND_INTEGRITY.md`](docs/SECURITY_AND_INTEGRITY.md).

## Documentation index

1. [`docs/TEACHER_SETUP.md`](docs/TEACHER_SETUP.md): the one-page setup
2. [`docs/GOOGLE_SHEETS_SETUP.md`](docs/GOOGLE_SHEETS_SETUP.md): Sheet, Apps Script, deployment, test
3. [`docs/GITHUB_PAGES.md`](docs/GITHUB_PAGES.md): publishing the student link
5. [`docs/SCORING.md`](docs/SCORING.md): the scoring model
6. [`docs/SECURITY_AND_INTEGRITY.md`](docs/SECURITY_AND_INTEGRITY.md): what is and is not protected
7. [`docs/TESTING_CHECKLIST.md`](docs/TESTING_CHECKLIST.md): pre-launch checklist
8. [`docs/TROUBLESHOOTING.md`](docs/TROUBLESHOOTING.md)
9. [`docs/SOURCES.md`](docs/SOURCES.md): where each external fact came from
10. [`docs/CONTENT_MAP.md`](docs/CONTENT_MAP.md): unit coverage, interaction map, visual concept
11. [`docs/DISCREPANCIES.md`](docs/DISCREPANCIES.md): things to confirm against your own instruction
12. `teacher-private/BLUEPRINT.md` and `teacher-private/QUESTION_BANK.md`: the assessment blueprint and full question bank with answers

## How the questions are protected (Dec 2026)

This repository is public, so no question, answer or answer key is stored here in readable form. The whole question file is published only as `content/sealed.json`, encrypted with the class code. The page asks for the class code (or takes it from a link that ends in `#CODE`), opens the file, and remembers the code on that device, so a refresh or a saved attempt keeps working. See `test-gate/gate.js`.

* There is no teacher preview on the student page. To see every question with its answer, use the answer key in the Unit's private Drive folder, or take the test in a private window.
* *Settings > Teacher reset* with the teacher code (in the Drive START HERE doc) wipes the attempt on that device. It opens no answers.
* Honest limit: a student who already has the class code can still dig answers out with developer tools, and older copies of some questions remain in this repository's history. Those questions were reworded or replaced in Dec 2026.
