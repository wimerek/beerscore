# Build card: Phase 2, blind entry and the Reveal button

*Drafted 2026-11-28. Waiting on Derek's approval of sections 2 and 3 before any code.*

## 1. What and why
Everyone rates a beer without seeing anyone else's scores. When Derek and Drew have both rated it, either of them presses **Reveal**, and the scores appear for everyone at once. This keeps each rating honest and makes the reveal the fun moment.

## 2. Acceptance criteria
- [ ] **AC1, blind entry.** Given a beer that hasn't been revealed, when anyone opens it, they see *who* has rated it (names only) but no scores, totals, family score, or combined score. If anyone except the rater tries to read a hidden rating, **the database refuses it.** That includes Drew trying to read Derek's rating and a guest reading anyone's. Signed-in Derek and Drew can still see their own rating.
- [ ] **AC2, the Reveal button.** Given an unrevealed beer, the Reveal button appears for signed-in Derek or Drew only once both of them have rated it. Example: Drew has rated and Derek hasn't, so there's no button. Once both have rated, the button appears. If a guest or anyone not signed in tries to reveal, **the database refuses it.** Revealing can't be undone.
- [ ] **AC3, after Reveal.** When Derek or Drew presses Reveal, every rating, the family score, and the combined score appear for everyone, with no reload needed. Example: Deep Seek with Derek 61, Drew 58, and a counting guest 70 shows family **59.5** and combined **63**, the same as card 01.
- [ ] **AC4, late ratings.** A rating added after Reveal is allowed, shows right away, is tagged **"rated after reveal,"** and counts in the scores like any other. A guest's late rating still has the Counts switch.
- [ ] **AC5, beers from before this card.** Beers rated before this card (Deep Seek and Citra) count as already revealed, so nothing that's visible now disappears.

**Not in this card:** un-revealing, a reveal animation or sound, notifications when the other person has rated, photos (phase 3), barcodes (phase 4), and editing a rating.

## 3. Decisions this card depends on (2026-11-28)
- **Blind is enforced by the database, not just hidden in the app.** Before Reveal, the rules refuse reads of anyone else's rating. (The alternative is honor system: hide scores in the app only, so anyone opening the browser's developer tools could peek. That's simpler, but it isn't actually blind.)
- Who has rated stays visible before Reveal (names only), so you know when to reveal.
- Only Derek and Drew can reveal, and only after both have rated.
- Phase 1 beers are treated as revealed.

## 4. Git flow
Branch `feature/blind-reveal`, then a PR when the tests pass, then the review pass, then Derek looks, then Derek merges to `main`. The new `firestore.rules` must be published in the Firebase console after merging.

## 5. Review pass
A fresh agent gets this card and the PR only. It checks that each AC has a passing test (with the test output as evidence), that there are no secrets, that the rules really refuse the AC1 and AC2 cases, and that the app works on a phone-sized screen.

## 6. Done
- [ ] All AC tests pass
- [ ] Review pass has no open issues
- [ ] Derek and Drew blind-rated a beer and revealed it on their phones
- [ ] Merged to `main`
