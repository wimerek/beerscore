# Build card: Phase 3, beer photos

*Filled 2026-11-28. Approved by Derek 2026-11-28.*

## 1. What and why
A photo of the can makes each beer easy to recognize, and can design is a scored category.

## 2. Acceptance criteria
- [ ] **AC1, add a photo.** On a beer's detail view, anyone (guests too) taps **Add photo**, takes or picks a picture, and it appears on that beer. A beer can have several photos, newest first.
- [ ] **AC2, kept small.** The phone shrinks each photo before saving: longest side at most 1280 px, saved as a JPEG under 300 KB. The database refuses a photo over 300 KB or anything that isn't a JPEG image. Example: a 4000×3000 photo is saved at 1280×960.
- [ ] **AC3, delete.** Signed-in Derek or Drew can delete any photo, after a confirmation. If a guest or anyone else tries, **the database refuses it.** Nobody can edit a photo after it's saved.
- [ ] **AC4, fast list.** Photos are only downloaded when a beer's detail view is open, never for the list.

**Not in this card:** thumbnails in the list, cropping or rotating, captions, and photos on ratings.

## 3. Decisions this card depends on (2026-11-28)
- Photos are stored in Firestore (`photos` collection, one document per photo), because Firebase Storage needs the paid plan.
- Photos stay visible before Reveal; seeing the can doesn't give away anyone's score.
- Deleting a beer (family only, from the Firebase console for now) leaves its photos behind; cleaning those up is left for a later card.
- 300 KB cap keeps the free 1 GB plan good for thousands of photos.

## 4. Git flow
Branch `feature/photos`, then a PR when the tests pass, then the review pass, then Derek looks, then Derek merges to `main`. Publish `firestore.rules` after merging.

## 5. Review pass
A fresh agent gets this card and the PR only: each AC's tests and output, no secrets, the rules really refuse the AC2 and AC3 cases, phone-size use.

## 6. Done
- [ ] All AC tests pass
- [ ] Review pass has no open issues
- [ ] Derek added a can photo from his phone
- [ ] Merged to `main`
