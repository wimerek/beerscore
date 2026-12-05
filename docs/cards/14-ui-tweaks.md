# Build card 14: UI tweaks and a Reveal view

*Approved by Derek 2026-12-04.*

## 1. What and why
A batch of fixes from using the app: a quieter header, a photo delete that doesn't cover the photo, Derek and Drew able to fix any rating, scores with a .5 that line up, and a Reveal you can actually watch.

## 2. Acceptance criteria
- [ ] **AC1, header.** "EST. 2026" is much smaller (11px to 8px). The bottle-cap logo is a bit larger (44px to 52px; 36px to 44px on narrow phones). Your name menu still fits on the same line on a 360px-wide phone.
- [ ] **AC2, photo delete.** The **delete** link moves off the photo to a small text link just under it (12px text, still 44px tall to tap). Nothing sits on top of the photo.
- [ ] **AC3, edit any rating.** Derek and Drew see **edit** on every rating: their own, each other's, and guests'. Editing someone else's rating is only offered after Reveal, so nobody sees a blind score early. If someone other than the rater changes it, the row says **edited by Derek** (or Drew). Delete stays as it is now (your own or a guest's).
- [ ] **AC4, kept clean.** **The database refuses** a rating edit from a guest or stranger, an edit to anyone else's rating before Reveal, a change to who rated it, and scores that don't add up.
- [ ] **AC5, .5 scores line up.** In the list, both score glasses keep the same width and position whether a score is 71 or 67.5, and the ".5" is drawn a little smaller (85%) next to the whole number (size picked by Derek from a prototype). Same treatment for the big Derek and Drew numbers on a beer's page.
- [ ] **AC6, Reveal view.** Pressing **Reveal scores** opens a full-screen Reveal view: the beer's name, Derek's and Drew's numbers rolling in big (Drew's a beat after Derek's), then Family and Combined. A **Done** button closes it and leaves you at the top of the beer's page. With "reduce motion" on, the numbers show without rolling.

**Not in this card:** changing who can delete a rating; redesigning the list rows.

## 3. Decisions
- `firestore.rules` changes (family can edit any rating after Reveal, plus an `editedBy` field). Derek publishes the rules after merging.
- App version goes to v13 (APP_VERSION and the service worker cache together).

## 4. Git flow
- Branch: `claude/project-thread-er1gvg`. Draft PR, fresh review, Derek merges.
