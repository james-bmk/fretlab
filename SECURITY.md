# FretLab security and release checklist

FretLab is a public, static GitHub Pages application. It has no server-side account system and does not require API secrets in frontend code. Songbooks, settings and optional CSV files are stored in the user's browser, not synced or encrypted by FretLab. Public repository history remains public even if a file is excluded from Pages.

## Release process
1. Work on a feature branch and open a pull request.
2. Run `node --test tests/stability.test.cjs` (Node 20+), plus `node --check` for changed JS.
3. In a browser served via HTTP(S), manually test all navigation, EN/VI, mobile layout, chord and scale rendering, audio play/stop, song editing/saving, CSV and XML import, and CSP console errors. Test from a fresh browser profile and with existing songbook data.
4. Review the diff for credentials, user-data transmission and potentially unsafe markup. Never commit API secrets or user songbooks.
5. Merge only after review/approval; verify the Pages deployment. Revert an offending commit if necessary; do not clear browser data as a first remedy.

## Current defense layers
- Strict script element sources, limited connection destinations, no object/frame embeds, no base-tag override, and no referrer by default. Inline legacy event handlers remain allowed until migrated; the policy is defense in depth, not a substitute for escaping/validating untrusted input.
- Validate and bound input, including localStorage records and streamed CSV/HTML. A damaged songbook is backed up before a replacement is stored.
- Keep the older V18 archive in Git history/repository but exclude it from the deployed website.
- Automated regression checks are intentionally dependency-free; they do not replace browser/device and audio testing.
- Enable two-factor authentication on the GitHub account, restrict third-party app access to FretLab, review collaborator access, and consider a protected main branch requiring the stability check before merging.

GitHub Pages does not provide arbitrary application-configured HTTP response headers; the embedded CSP cannot enforce frame-ancestors, and HTTPS does not protect data from malicious scripts running on the same origin. Do not put passwords or confidential data in the songbook.
