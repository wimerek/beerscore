# Build card: Phase 2b, sort, filter, and install

*Filled 2026-11-28. Approved by Derek 2026-11-28.*

## 1. What and why
As the list grows, Derek and Drew want to find the best beers fast and narrow the list down. They also want the app on the home screen like a real app.

## 2. Acceptance criteria
- [ ] **AC1, sort.** The list has three sort buttons: **Score** (the default, highest combined score first), **Newest**, and **Name A–Z**. When sorting by Score, hidden beers come after revealed ones, and beers with no ratings come last. Example: Deep Seek 63, Citra 43.5, a hidden beer, and an unrated beer sort in that order.
- [ ] **AC2, filter.** A search box matches beer name or brewery (any case, any part of the word). Chips filter to **All**, **Revealed**, **Hidden**, or **Not rated by me**. "Not rated by me" uses your role when you're signed in as Derek or Drew, and the ratings made on this phone when you're a guest. Example: searching "stoup" shows only Citra IPA.
- [ ] **AC3, choices stick.** The sort and chip you pick are still selected after you close and reopen the app on that phone. The search box starts empty.
- [ ] **AC4, Add to Home screen.** The app has a web manifest (name "Beerscore", an icon at 192 and 512 px, opens full screen without a browser bar) and a service worker, so Chrome on Android offers "Install app." Once installed, it opens offline and shows the last-loaded list.

**Not in this card:** photos (card 04), editing or deleting ratings (card 05), sorting by family score, and filtering by style.

## 3. Decisions this card depends on (2026-11-28)
- "Score" means the combined score, the same number the list shows.
- Choices are saved per phone (browser storage), not shared between people.
- Offline means read-only: you can browse what was last loaded, and new ratings wait until you're online.

## 4. Git flow
Branch `feature/sort-filter-install`, then a PR when the tests pass, then the review pass, then Derek looks, then Derek merges to `main`.

## 5. Review pass
A fresh agent gets this card and the PR only. It checks each AC's tests and output, that there are no secrets, and phone-size use.

## 6. Done
- [ ] All AC tests pass
- [ ] Review pass has no open issues
- [ ] Derek installed it on his phone from Chrome
- [ ] Merged to `main`
