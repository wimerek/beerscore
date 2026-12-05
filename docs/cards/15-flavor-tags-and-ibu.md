# Build card 15: flavor tags and IBU

*Drafted 2026-12-05. Approved by Derek 2026-12-04 6:58 PM PT. Mockups: "Flavor and IBU in Beerscore" row of https://claude.ai/artifact/DNYLHyRRkR19rPcAY9hPk1*

## 1. What and why
Every beer can carry its IBU (bitterness) and up to 6 flavor tags picked from a fixed word list. The Hunt List (card 16) uses the same words, so a Hunt List beer's tags carry straight into Beerscore when you rate it, and later the two can be compared ("you both liked roast").

## 2. Acceptance criteria
- [ ] **AC1, entry.** Add a beer has an optional **IBU** box (whole number, 0 to 150) beside ABV, and a **Flavor** picker: the vocabulary as tap-to-toggle pills in four groups (Hops, Fruit and sour, Malt, Barrel and spice). Up to 6 can be on; a 7th tap does nothing and the "N of 6" count says so.
- [ ] **AC2, edit.** The beer **edit** link (card 13) opens the same IBU box and picker, filled in. Clearing IBU or every pill removes them. Family only, same as other beer edits.
- [ ] **AC3, display.** The detail view shows IBU and the tags as Display A (picked 2026-12-04): "· 45 IBU" at the end of the meta line, and the tags as chips under it. A blank IBU or no tags leaves nothing behind: no dash, no empty row, no label.
- [ ] **AC4, kept clean.** **The database refuses** an IBU that isn't a whole number from 0 to 150, more than 6 tags, a tag not in the vocabulary, or a repeated tag. Same family-only edit rule as card 13.
- [ ] **AC5, one list.** The vocabulary lives in one file (`flavors.js`), and a test checks it matches the copy in `firestore.rules`, so the two can't drift.

- [ ] **AC6, look it up.** Under the Flavor picker, a **look up flavors** link opens Untappd's search for the beer's name and brewery (`https://untappd.com/search?q=...`) in a new tab, so you can read its flavor profile and tap the matching pills. It only appears once a name is typed. (Picked by Derek 2026-12-04: the link only, no style hints.)

**Not in this card:** copying tags and IBU from a Hunt List beer (that's in card 16: see section 3), tasting notes (free text, its own idea), automatic lookup by AI (needs a small server; see section 3), filtering or sorting by flavor, showing tags in list rows, and per-person tags.

## 3. Decisions
- 2026-12-05: Derek wants flavor profile and IBU in Beerscore itself, not only on the Hunt List.
- Tags belong to the beer, not to each rater, like style and ABV. (Open: say so if you'd rather each of you tag what you taste.)
- **Fixed vocabulary = Grok's `flavor_vocab` in `data/hunt-list.json`** (2026-12-04: Grok shipped its own 22 words, and we adopted them so all 64 Hunt List beers already match; pending Derek's confirmation):
  - Hops: citrus, tropical, pine, resin, floral, herbal, crisp
  - Fruit and sour: stone-fruit (shown as "stone fruit"), berry, tart, funky
  - Malt: bready, malty, caramel, toffee, roast, coffee, chocolate
  - Barrel and spice: vanilla, bourbon, smoky, spicy
- Notes stay a separate free-text field (not built yet; not in this card).
- **Hunt List copy-over (card 16, later):** "Rate it in Beerscore" on a Hunt List beer creates the Beerscore beer filled with name, brewery, style, ABV, IBU, flavor tags and a `huntId`, or links an existing beer with the same name and brewery. Everything stays editable. Tags from Grok outside the vocabulary are dropped on copy.
- 2026-12-04: Derek asked for a flavor search at entry, since labels often don't list it. No free beer database gives flavor tags. Untappd's API isn't a realistic option, and an API key can't be kept secret in a GitHub Pages app. A true automatic AI lookup would need Firebase Functions, which needs the Blaze pay-as-you-go plan with a card.
- `firestore.rules` changes (new `ibu` and `flavors` fields). Derek publishes the rules after merging. No new dependencies.

## 4. Git flow
Branch `feature/flavor-ibu`, a pull request (PR) when the tests pass, the review pass, then Derek looks and merges to `main` (merging is what deploys it). Built on top of card 14 (UI tweaks), which also changes the rules, after it merges.

## 5. Review pass
A fresh agent gets this card and the PR only: each AC's tests and output, rules tests on the emulator, no secrets, phone-size use (every pill at least 44px tall to tap).

## 6. Done
- [ ] All AC tests pass
- [ ] Review pass has no open issues
- [ ] Derek tried it on his phone and published the rules
- [ ] Merged to `main`
