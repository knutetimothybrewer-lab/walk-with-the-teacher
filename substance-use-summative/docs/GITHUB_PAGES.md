# Publishing on GitHub Pages

The site is plain files, so Pages can host it for free. **Decide how to protect the answer key first** (see `SECURITY_AND_INTEGRITY.md`).

## How it is published now
The folder is part of the public `walk-with-the-teacher` repository, which GitHub Pages serves. Only the encrypted question file (`content/sealed.json`) is public; the readable questions and the key are in the private `health-tickets-private` repository.

## Updating
Copy `authoring/` and `static-codes.json` from the private repository (git ignores them here), edit, run `npm run build` and `npm test`, then commit `content/sealed.json`. Students who are mid-attempt keep their progress as long as the content version is unchanged.

## Local testing
`file://` does not work (browsers block JavaScript modules there). Use `npm run serve` or any static server.
