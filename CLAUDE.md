# FretLab project instructions

FretLab is a public, static guitar, bass and piano learning studio for beginners and improving players.
There is no backend, account system or build step. Read `SECURITY.md` for the release checklist and
defense layers; its rules apply to every change.

## Modules and source structure
Navigation is defined by `navs` in `app.js`. Root files are the production source.

| Module | Main files |
| --- | --- |
| Shell, navigation, Home, Fretboard, Ear training, audio | `app.js`, `curriculum.js` |
| Piano | `piano.js` |
| Piano Companion: voicings, voice leading, two hands, chord finder (bilingual in file) | `companion.js`, `companion.css` |
| Songs: songbook, chord charts, import, transpose | `songs.js`, `discovery.js`, `spotify-local.js`, `chord-csv-worker.js` |
| Progression Builder | `builder.js` |
| Bass Fill Builder | `bass-fill.js`, `bass-fill.css`, `bass-genre.js`, `bass-genre.css`, `bass-editor.js`, `bass-editor.css` |
| Theory | `theory.js`, `theory-guide.js` |
| Vietnamese localization | `vi.js` |
| Shared input guards | `safety.js` |
| Page, CSP, script order | `index.html` |
| Regression tests and CI | `tests/stability.test.cjs`, `.github/workflows/stability.yml` |

`FretLab-v18/` is an archive. Never modify it, copy changes into it or treat it as current source.

## Architecture
- Vanilla HTML, CSS and JavaScript only: no framework, bundler, transpiler or runtime dependency.
- Must run as-is on GitHub Pages: relative asset paths, no server code, no custom response headers.
- Classic scripts share one global scope. Load order in `index.html` matters: `safety.js` first, `app.js` last.
- Pages render HTML strings into `#app`. Stop audio, timers and workers when leaving a page (see `go()`).
- When a shipped JS or CSS file changes, update the `?v=` cache version in `index.html`
  (the CSV worker's version is in `spotify-local.js`).
- `_config.yml` controls what Pages publishes. Keep the archive and tests excluded.
- Reuse existing helpers first: `safety.js` (`flOwn`, `flNumber`, `flString`, `flBool`, `flReadResponse`),
  `app.js` (`escapeHTML`, `button`, `opts`, `toast`, `playNote`, `playSeq`, `stopSequence`) and the
  chord and scale logic already in the module. Do not add a parallel implementation.

## Design and responsive UI
- Dark theme with gold and mint accents. Use the variables in `style.css` `:root`
  (`--bg`, `--card`, `--line`, `--txt`, `--muted`, `--accent` gold, `--mint`, `--danger`), not new colors.
- Reuse existing classes and components. System font stack; no web fonts or CDNs.
- Check phone (360px), tablet, desktop and short landscape layouts. Keep touch targets usable,
  focus outlines visible, and `aria-*` labels on controls.

## English and Vietnamese
- Every user-facing string, including toasts, confirms, placeholders, `aria-label` and `title`, needs both
  languages. Most go in `vi.js` (exact entries, or regex rules for dynamic text).
- Theory and Bass Fill also hold bilingual content in their own files; follow the local pattern.
- Do not translate song titles, lyrics, chord symbols, note names or user-entered values (see `viSkip`).

## Music accuracy and teaching
- Verify intervals, chord tones, scales, keys, tunings and fingerings; test all 12 roots when logic changes.
- Standard tuning: guitar E A D G B E, bass E A D G. Respect slash-chord bass notes.
- Explain in plain, beginner-friendly language: define a term when first used and say what to play or hear.

## Content rights
Do not import, bundle or reproduce copyrighted lyrics, tabs, charts, recordings or datasets without
authorization. Use original or public-domain examples. Users' own imports stay on their device.

## Security and user data
- Treat all input as untrusted: fields, files, XML, CSV, fetched pages, URLs and stored data.
  Validate, bound and escape it before use; never build handlers or markup from raw values.
- Do not loosen the CSP or add origins without explicit approval. Add no new inline scripts, `eval`
  or remote scripts. Existing inline event handlers are legacy, not a license to inject data into them.
- Never commit API keys, tokens, credentials or user songbooks. Frontend code cannot keep secrets.
- Preserve stored data: `localStorage` keys `fretlab-data-v1`, `fretlab-songbook-v1`,
  `fretlab-songbook-recovery-*`, `fretlab-builder-v1`, `fretlab-bass-fill-v1`, `fretlab-bass-genre-v1`, `fretlab-bass-editor-v1`, `fretlab-bass-editor-recovery-*`, `fretlab-lang-v1`,
  `fretlab-companion-v1`,
  and IndexedDB `fretlab-chordonomicon-v1`. Never rename, clear or change their shape without a
  backward-compatible migration that keeps the original recoverable.

## Testing
Run before every commit (Node 20+):

```bash
node --test tests/stability.test.cjs
```

Also run `node --check` on changed JS files. Add a regression check for new behavior or a fixed bug.
Never weaken, skip or delete a test to make it pass. Automated tests do not cover browsers or audio:
follow the manual checks in `SECURITY.md` for UI changes and say which ones were not run.

## Workflow
1. Preserve existing features unless the task says to change them.
2. Work on a feature branch; never commit or push directly to `main`.
3. Open a PR. The stability check must pass and the PR needs independent review.
4. Do not merge or deploy without the owner's explicit approval. Merging to `main` deploys production.

## Working efficiently
- Search first and read only the relevant parts; several source files are large and densely packed.
- Make focused edits that match the surrounding style. No unrelated refactoring or reformatting.
- Report concisely: what changed, what was verified, what was not.
