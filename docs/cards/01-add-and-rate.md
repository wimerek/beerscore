# Build card: Phase 1, add a beer and rate it

*Filled 2026-11-28. Lives in the repo at `docs/cards/01-add-and-rate.md`.*

## 1. What and why
Derek, Drew, and guests can add a beer and rate it from a phone, and see each beer's family score and combined score. This is the smallest version that replaces rating on paper or in chat.

## 2. Acceptance criteria
Each criterion becomes at least one automated test. The worked examples are the test data.

- [ ] **AC1, add a beer.** Given the beer list, when someone adds a beer with a name and brewery (style and ABV optional), then it appears in the list. A beer with no name or no brewery is refused with a message.
- [ ] **AC2, rate a beer.** Given a beer, when a rater enters four scores from 1 to 10 in half steps, then the total is taste×4 + can×3 + aftertaste×2 + smell×1. Example: 7.5 / 8 / 6 / 5 gives 30 + 24 + 12 + 5 = **71**, and all 10s gives **100**. A score of 7.25, 0, or 11 is refused.
- [ ] **AC3, scores.** The family score is the average of Derek's and Drew's totals. The combined score is the average of every rating with Counts switched on. Example: Deep Seek has a family score of (61 + 58) / 2 = **59.5**. If a guest who counts rates it 70, the combined score is (61 + 58 + 70) / 3 = **63**.
- [ ] **AC4, the Counts switch.** Each guest rating has a Counts switch, which starts on. Signed-in Derek or Drew can flip it, and the combined score updates. If a guest or anyone not signed in tries to flip it, **the database refuses it**. That's tested against the security rules themselves, not just by hiding the button. Switching it off and back on gives the original combined score.
- [ ] **AC5, guests and sign-in.** A guest opens the link, types a name, and rates without signing in. Derek and Drew sign in once with Google. A guest cannot change or delete anyone else's rating, and the database refuses it if they try.

**Not in this card:** blind entry and Reveal (phase 2; in phase 1, everyone sees scores right away), photos (phase 3), barcodes (phase 4), wrapping the app as an Android app (phase 5, nice-to-have, last), editing a beer after adding it, and any look-and-feel polish beyond "usable on a phone."

## 3. Decisions this card depends on (2026-11-28)
- Scores are 1 to 10 in half steps, nothing finer.
- Guests count equally by default, with a Counts switch on each guest rating. Only Derek and Drew can flip it.
- Derek and Drew sign in with Google (Firebase Auth). Guests don't sign in.
- Family score and combined score are both plain averages of totals.
- Seed data is loaded at setup. Both seeds only have totals, so they're stored as total-only ratings marked "seed," with no made-up category scores.

| Beer | Brewery | Style | Drew | Derek |
|---|---|---|---|---|
| Deep Seek | Block 15 | West Coast IPA | 58 | 61 |
| Citra IPA | Stoup | IPA | 37 | 50 |

ABV is blank for both, to fill in later. Can photos are saved in `beer-ratings/seed-photos/` for phase 3.

## 4. Git flow
Branch `feature/add-and-rate`, then a PR when the tests pass, then the review pass, then Derek looks, then Derek merges to `main`.

## 5. Review pass
A fresh agent gets this card and the PR only. It checks that each AC has a passing test (with the test output as evidence), that there are no secrets in the code, that the security rules really refuse the AC4 and AC5 cases, and that the app works on a phone-sized screen.

## 6. Done
- [ ] All AC tests pass
- [ ] Review pass has no open issues
- [ ] Derek and Drew each rated a beer on their phones
- [ ] Merged to `main`
