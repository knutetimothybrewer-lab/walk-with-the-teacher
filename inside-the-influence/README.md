# Inside the Influence

An animated, self-paced health-education module for grades 9–12 on recreational, street and illegal drugs. It takes about 35 minutes.

Everything is in one file, `index.html`, with no build step, frameworks, outside assets or network calls. Student progress is saved only in the browser (localStorage).

## What students do

1. **Welcome:** enter a name and class period. Both are stored on this device only.
2. **Primer (about 2 min):** the reward pathway and dopamine, the teen brain and prefrontal cortex, and tolerance, dependence and addiction.
3. **11 modules (about 2.5 min each):**
   1. Alcohol
   2. Nicotine (vapes, e-cigarettes, pouches)
   3. Cannabis
   4. Opioids and fentanyl
   5. Prescription stimulants
   6. Benzodiazepines
   7. MDMA
   8. Cocaine and meth
   9. Psychedelics and dissociatives (LSD, psilocybin, ketamine, DXM)
   10. Inhalants and store-shelf products (kratom, tianeptine, nitrous, delta-8)
   11. Anabolic steroids

   Each module has the same screens: meet the substance, an animated body journey (body, brain and synapse), a timeline, short- vs. long-term effects with overdose signs, Delaware law, a scenario, myth/fact cards, and 3 scored checks (one is mixed review).
4. **Closing (about 3 min):** refusal skills practice, helping a friend, naloxone and overdose response, and where to get help.
5. **References**, then the **results page**.

A "Get help" bar (988, SAMHSA, Poison Control, 911) is on every screen.

## Scoring

- Each of the 33 checks is worth 1 point: full credit on the first try, half credit on the second, 0 after that.
- After a wrong first try, students get a hint aimed at their misconception, a "Replay that part" button, and their wrong choice grayed out.
- After a wrong second try, the answer is revealed with an explanation, and they must click "Got it" to move on.
- **Score** = (first-try × 1 + second-try × 0.5) ÷ 33 × 100.

The results page shows:

- the score and its formula, time spent, and first-try, second-try and needs-review counts;
- per-substance bars;
- concepts to review, each with Replay, Go to module and Practice buttons;
- a practice retake, which never changes the official score;
- Copy results, and Print / save as PDF;
- a completion code.

## Collecting results

**Screenshot (default):** the results page shows a blue-bordered box and the keyboard shortcut for taking a screenshot on each device. The box holds the student's name, period, finish time, score, first-try, second-try and needs-review counts, time spent and a completion code. At the top of the box, a green **COMPLETE** badge shows the student's name in large type once all 33 checks are answered. Until then, an orange **NOT COMPLETE** badge shows how many checks are left, and no completion code is given. Students screenshot the box and submit the image. It fits on one screen on Chromebooks and phones.

**Checking a screenshot:** open `index.html?verify=1` and type in what you see: name, period, score, the three counts, the finish time and the code. Then click Check. The name isn't case-sensitive. If any of these values was edited, the code won't match. This deters casual editing, but it isn't secure: anyone who reads the page source can make a matching code. To make codes unique to your class, change `CODE_SALT` in `CONFIG` near the top of the script.

**Copy results (optional):** students can also click **Copy results** and paste the text instead. Pasting that text into the `?verify=1` box fills in the fields for you.

**Optional auto-submit:** set `SUBMIT_URL` in `CONFIG` (for example, a Google Apps Script web app URL). A "Submit to teacher" button then POSTs the results as JSON. It is empty by default, so nothing leaves the browser.

## Teacher tips

- **Shared Chromebooks:** open `index.html?teacher=reset` to clear the saved progress on that device.
- **Template preview:** open `index.html?dev=1` to see a caffeine test module that students never see.
- **Map** (top right) lets students jump back to any section they have reached.
- **Reduce motion** in the top bar turns animations off. The page also follows the device's reduced-motion setting.
- **Keyboard:** the arrow keys or Page Up/Down move between screens, Tab and Enter work everywhere, and match items work by click-to-place.

## Editing content

All lesson text lives in the `CONTENT` object (primer, modules, closing, tags, refs), separate from the rendering code. Laws were last verified on 2026-12-06 (`CONFIG.LEGAL_VERIFIED`). Check the legal screens each year. These items were the least certain when written:

- Delaware HB 241 (2025) civil-citation details and current fine amounts for underage alcohol and cannabis.
- DEA's temporary scheduling of 7-OH (noticed October 2026).
- Status of the broader federal marijuana rescheduling.
- Any Delaware Good Samaritan provision specific to underage alcohol.

## Publishing on GitHub Pages

1. Push this repository to GitHub.
2. In the repository, go to **Settings → Pages**. Under "Build and deployment", choose **Deploy from a branch**, pick the branch (usually `main`) and the `/ (root)` folder, then click **Save**.
3. After a minute, the page is live at `https://<your-username>.github.io/<repo-name>/inside-the-influence/`.
4. Share that link with students, for example in Google Classroom.

It also works from a USB drive or a local folder: double-click `index.html`.

## Tests

`tests/full-flow.js` is a Playwright script. It:

- walks the entire lesson, answering in a first-try / wrong-then-right / wrong-twice pattern;
- checks every check's credit and the final score math;
- checks copy, practice mode, review jumps, replay, the `?verify` panel, print/PDF and mobile layouts;
- fails on any console error.

```bash
node inside-the-influence/tests/full-flow.js
```

The script needs Playwright with Chromium (`npm i playwright`). Screenshots are saved to `tests/shots/`.
