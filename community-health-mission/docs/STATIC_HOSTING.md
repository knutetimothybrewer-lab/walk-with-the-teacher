# Static hosting (GitHub Pages) with screenshot submission

Why: some student Chromebooks block `script.google.com`, so the Apps Script web app never loads. `dist/static/index.html` is the
same assessment as a single page that runs entirely in the student's browser. There is no Apps Script, no Sheet and no server.

**Student link (after the branch is merged to main):**
`https://knutetimothybrewer-lab.github.io/walk-with-the-teacher/community-health-mission/dist/static/index.html`

## What students do
Open the link, type the class code you give them, a roster ID and name, and pick their block. Everything else is unchanged (23
units, 3 attempts, hints, 100/85/75/0 credit, 90 minute limit). On the results page they screenshot the top section (name, score,
Receipt ID, time) and turn in the screenshot. Nothing reaches you automatically.

## What changed from the Apps Script version
| | Apps Script | Static |
|---|---|---|
| Grading | on the server | in the student's browser |
| Results to you | Google Sheet | screenshot the student submits |
| Resume after refresh | any device | same browser only (saved in localStorage) |
| Teacher panel, preview, CSV | yes | no |
| Answer key | private server code | encrypted inside the page, opened by the class code |

## Honest limits
- **The class code is the key.** The page holds the answers only as an AES-GCM blob (PBKDF2-SHA256, 150k iterations). View-source
  shows nothing readable. A student who knows the code and uses the browser console can still decrypt it, so treat this as a
  speed bump. Do not reuse a code that is public (for example one on a slide students keep).
- **A screenshot is not proof.** A student can edit the page in developer tools, or clear site data to get fresh attempts.
  Spot-check by asking a few students to reopen the page, or compare the Receipt ID and time against the class period.
- Roster ID is self-typed; two students can type the same one on different machines without conflict.

## Keeping the class code private
The code lives in `private/static-codes.json` (git-ignored): `{ "classCodes": ["MISSION-XXXXX"] }`, or set
`CHM_STATIC_CODES="CODE1,CODE2"`. Keep a copy in the private Drive folder with `keys.json`. Rebuild with `node tools/build.js`
(needs `private/keys.json`) and commit `dist/static/index.html`. Changing the code changes the encrypted blob, so old links keep
working but the old code stops opening it.

## Test
`npm run test:static` drives a real Chrome through the page from a local file: wrong code refused, answer all 23 units, refresh
mid-way, submit, results, no answer text in the page source, teacher panel unreachable.
