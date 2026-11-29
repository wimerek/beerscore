# Build card: updates show right away

*Filled 2026-11-28 after Drew's phone kept an old family list after card 10 merged.*

## 1. What and why
After a deploy, a phone could show a mix of new and old app files for up to about 10 minutes (GitHub Pages lets browsers keep files that long). Drew's phone showed the new logo but the old Sign out button and the old family list, so he still rated as a guest.

## 2. Acceptance criteria
- [x] **AC1.** The app always checks its own files with the server (still falling back to the saved copy offline), and a new service worker downloads fresh copies, never the browser's stale ones.

- [x] **AC2.** The app shows its version ("App v10") under the sign-in line, matching the service worker cache, so a phone running old files is obvious at a glance.
- [x] **AC3.** Dragging a rating slider doesn't also scroll the page (Drew's phone kept popping its bottom bar while sliding).

## 3. Decisions
No new dependencies, no rules change. Cache bumped to v10.
