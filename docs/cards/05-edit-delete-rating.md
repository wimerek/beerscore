# Build card: edit or delete a rating

*Filled 2026-11-28. Approved by Derek 2026-11-28.*

## 1. What and why
Mistakes happen: a slip on a picker, or a change of mind after a second can. Derek and Drew can fix their own ratings and clear out junk guest ratings.

## 2. Acceptance criteria
- [x] **AC1, edit your own rating.** Signed-in Derek or Drew sees **Edit** on their own rating. It reopens the four pickers with the saved scores, and saving updates the total. Example: Derek's 7 / 7 / 7 / 7 (70) edited to 8 / 7 / 7 / 7 becomes **74**. A seed (total-only) rating can be edited into full scores. **The database refuses** anyone editing someone else's rating (a guest, a stranger, or Drew editing Derek's), changing anything besides the scores, or saving a total that doesn't match.
- [x] **AC2, "edited" tag.** A rating changed after it was first saved shows an "edited" tag. Editing before Reveal stays blind: other people still can't see the scores.
- [x] **AC3, delete.** Derek and Drew can delete their own ratings and any guest rating, after a confirmation. **The database refuses** a guest or stranger deleting any rating, and Derek or Drew deleting the other's rating.

**Not in this card:** guests editing their own ratings (they don't sign in, so the database can't tell whose rating is whose), edit history, and editing beers.

## 3. Decisions this card depends on (2026-11-28)
- Edits change only the scores and total (plus an `editedAt` time); the rater, beer, and Counts stay as they were.
- Card 01 let family delete any rating; this card narrows that to their own plus guest ratings.

## 4. Git flow
Branch `feature/edit-delete-rating`, then a PR when the tests pass, then the review pass, then Derek looks, then Derek merges to `main`. Publish `firestore.rules` after merging.

## 5. Review pass
A fresh agent gets this card and the PR only: each AC's tests and output, no secrets, the rules really refuse the AC1 and AC3 cases, phone-size use.

## 6. Done
- [x] All AC tests pass
- [ ] Review pass has no open issues
- [ ] Derek edited a rating on his phone
- [ ] Merged to `main`
