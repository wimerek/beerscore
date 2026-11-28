# Build card: photo thumbnails in the list

*Filled 2026-11-28. Approved by Derek 2026-11-28.*

## 1. What and why
A small picture of the can in the list makes beers easy to spot at a glance, without downloading full-size photos for every beer.

## 2. Acceptance criteria
- [x] **AC1, thumbnail in the list.** A beer with a photo shows a small square thumbnail at the left of its row. A beer without one shows a plain placeholder, so the rows stay lined up. The list still never downloads full-size photos.
- [x] **AC2, made automatically.** Adding a photo to a beer with no thumbnail also saves a tiny copy (a 120 × 120 JPEG, cropped from the middle, around 5 KB). For beers that already have photos, the copy is made the first time anyone opens that beer.
- [x] **AC3, stays in sync.** If Derek or Drew deletes the photo the thumbnail came from, the thumbnail switches to the next photo, or goes away if none are left.
- [x] **AC4, kept small and safe.** **The database refuses** a thumbnail over 20,000 characters (about 15 KB), anything that isn't a JPEG, one pointing at a photo that doesn't exist or belongs to another beer, and overwriting an existing thumbnail. Only Derek or Drew can delete a thumbnail.

**Not in this card:** picking which photo is the thumbnail, and cleaning up thumbnails of deleted beers.

## 3. Decisions this card depends on (2026-11-28)
- Thumbnails live in their own `thumbs` collection, one document per beer (named by the beer's ID), so the list downloads only these tiny copies.
- The newest photo is used when a thumbnail is (re)made.

## 4. Git flow
Branch `feature/thumbnails`, then a PR when the tests pass, then the review pass, then Derek looks, then Derek merges to `main`. Publish `firestore.rules` after merging.

## 5. Review pass
A fresh agent gets this card and the PR only: each AC's tests and output, no secrets, the rules really refuse the AC4 cases, phone-size use.

## 6. Done
- [x] All AC tests pass
- [ ] Review pass has no open issues
- [ ] Derek sees thumbnails on his phone
- [ ] Merged to `main`
