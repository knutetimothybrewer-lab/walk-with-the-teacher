# Security and integrity: what is and is not protected

**A static GitHub Pages site cannot be made cheat-proof.** Everything the browser can read, a determined student can read. This project adds reasonable layers and is honest about the limits.

## Layers
1. **Questions locked behind the class code.** The whole question file is published only as `content/sealed.json`, encrypted with the class code. Inside it, answers are salted hashes and explanations appear only after the third wrong attempt or, for a question asked in parts, when its last part is done. Readable questions and keys are in the private repository.
2. **Optional server grading** (`gradingMode: 'server'`). The build also makes `private/content.server.js`, which has no hashes, answers or explanations. Each "Check answer" is sent to your Apps Script, which compares against the key in `KeyData.gs` (inside your Google account), counts the attempt, and returns the explanation only after attempt 3. This removes offline answer-guessing from the page.
3. **Attempts cannot be refreshed away.** An attempt is stored before it is graded; a tab closed mid-check counts as used; in server mode the server counts too.
4. **Server re-scoring.** `submit` recomputes the score from the attempts using the hashed key (the client's own total is only a cross-check) and records `Client/server score mismatch`, `Local data modified` (a checksum on the saved session), or `Points possible != 100` in the *Integrity Check* column.
5. **One submission per student.** The server refuses a second start or submit for the same first name + last name + block once a submission exists (until you reset). If a duplicate arrives anyway (for example two devices at once) it is written as `DUPLICATE: REVIEW` and does not count until you accept it.
6. **No teacher preview or dashboard on the site** (removed Dec 2026). The teacher reset code is checked by hash and only wipes an attempt.
7. **The class code** opens the questions. It is not stored in the page.
8. **Randomization.** Question order, answer order, numeric/product variants, scenario names and branches differ between neighbours. The answer position is spread evenly (checked by a test).

## Known limits
* Students can share answers verbally or photograph screens.
* In **local** mode, a student with developer tools can test guesses against the hashes. Use server grading when this matters.
* The URL carries no state, so there is nothing to edit in the address bar to reveal answers.
* Older copies of some questions remain in the public repository's history. Those questions were reworded or replaced in Dec 2026.
* Web-app URLs are "anyone with the link". The script only accepts the documented actions and validates every field, but it is not authenticated for students (it cannot be: they have no accounts).
* Google Apps Script quotas apply (about 20,000 URL calls/day for consumer accounts and 30 simultaneous executions). A 30-student class submitting at once is well within limits; in server mode each attempt is a call, so a class of 30 makes roughly 2,000 calls.

## Privacy
Collected: first name, last name, class block, class code, timing, answers. Not collected: weight, height, BMI, health conditions, free text, location, cookies, analytics or third-party requests. Data goes only to the Google Sheet you own.
