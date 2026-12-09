# Build card 17: the Style Map (what each beer style means)

*Drafted 2026-12-05. Designed in a grill session with Derek on 2026-12-05; he said "let's build it" at 10:20 AM PT. Bake-off canvas (picks below): https://claude.ai/artifact/4C1BkxFCrkVwDBS9JfVBDA*

## 1. What and why
A zoomable picture of beer styles that we can glance at when we're not sure what a "black IPA" or a "Mosaic IPA" is. It's built only from Grok's `data/beer-styles.json` (PR 24). Nothing is invented, and a missing range says "not sourced".

## 2. Acceptance criteria
- [ ] **AC0, where it lives.** A **?** with no circle, in the Fraunces title font at 18px, sits on the Beers list bar after Filter. It has a screen-reader label and is at least 44px to tap. It opens the Style Map at `#styles`. The Beers tab stays highlighted. `#styles/<id>` opens the map with that style's card showing, so the phone's Back button closes the card. A back link returns to the list.
- [ ] **AC1, the data file.** A test checks `data/beer-styles.json`: ids are unique, every parent exists, main styles hang off a family, every flavor word is in the app's flavor list, every range is low to high, and every link's two ends exist. A bad file fails the build.
- [ ] **AC2, the wheel (option D).** Families are in the middle, the 15 main styles are around them, and the sub-styles are in the outer ring. Each slice is filled with the beer's color, taken from the middle of its SRM range. A style with no color in the data gets a paper fill and a dashed edge, and the key explains this. Sub-style names show only once you zoom in. You can pinch, drag, scroll or double-tap to zoom, like a map. There are no zoom buttons.
- [ ] **AC3, the card (option F1, merged).** Tapping a slice opens a bottom sheet. It shows the name, a line naming its family (and "branch of …" for sub-styles), the definition, the "what makes it distinct" bullets, ABV, IBU and color, and the flavor words. Each of ABV, IBU and color is a dot on a thin scale, with the number on the right, for example "7.25% (5.5–9)". A missing range shows **not sourced**. The only source label is a tiny line at the bottom. Tapping a family in the middle shows its plain explainer.
- [ ] **AC4, hops (option G1).** The Single-hop IPA card lists the six hops. Tapping one shows its aroma, flavor words and origin. This is what answers "what is a Mosaic IPA?".

**Not in this card:** the spectrum chart, the flavor zones (Derek's second choice), the guided journeys (dropped: "we make our own journeys through the image"), a search box (dropped), and "styles you've tried" markers. Those markers would go on the beer lists, never on the map.

## 3. Decisions (Derek, 2026-12-05)
- Name: **Style Map**. "Style" is the official term (BJCP, Brewers Association).
- Picture first, made for the phone. Small details appear as you zoom in, like a map. Less is more: no source labels except a tiny line at the bottom.
- Main view D (wheel), with A (flavor zones) as a possible later add. Tap card F1, using the dots from F1-C and the numbers from F1-B. Hops G1. The **?** is Q4 (serif, no circle) on the Beers list bar. The size wasn't stated, so the builder used 18px, the recommended option.
- No rules change, and no new dependency. App v16.

## 4. Words (glossary)
| On screen | Means | In the data/code |
|---|---|---|
| Style Map | this page | `#styles`, `styles.js` |
| family | Ale, Lager, Wild / Sour | `families[]`, ring 1 |
| style | a main style, such as American IPA | `styles[]` with `zoom: 2`, ring 2 |
| sub-style | a variant or branch, such as Black IPA | `styles[]` with `zoom: 3`, ring 3 |
| color | beer color as SRM, pale to black | `positions.color_srm`, `stats.primary.srm` |
| not sourced | the data has no number for it | `null` in the file |

## 5. Git flow
Branch `claude/project-thread-z52vab`, a draft pull request (PR) when the tests pass, a review pass, then Derek looks and merges to `main` (merging is what deploys it).

## 6. Done
- [ ] All AC tests pass
- [ ] Review pass has no open issues
- [ ] Derek tried it on his phone
- [ ] Merged to `main`
