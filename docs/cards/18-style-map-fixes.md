# Build card 18: Style Map fixes (colors, source note, label fit)

*Drafted 2026-12-09 from Derek's notes after trying card 17 on his phone: "how can we fill in the unsourced colors? … drop the source callouts to a much smaller font and transparent in bottom right … test how the words fit into the sections … at different zoom levels."*

## 1. What and why
Card 17 left seven styles marked "color not sourced," the source lines were distracting, and some labels spilled out of their slices when zooming. This card fixes all three without inventing any numbers.

## 2. Acceptance criteria
- [ ] **AC1, colors from the guides.** A style with no BJCP color uses the other guide's range when there is one. Session IPA takes BA 2026's SRM 3–12 and IBU 20–55 (GABF 2026, category 18). A style that the guides tie to a base style borrows that base's color and says so on its card: Single-hop IPA uses American IPA ("BJCP: classic IPAs with special hops stay American IPA"), Barrel-aged Imperial Stout uses its base, Imperial Stout, and Triple IPA uses Double IPA, marked "no official range." A style whose color the guides say *varies* (Sour & Wild Ale, American Wild Ale, Fresh-Hop Ale) gets a pale-to-black gradient on the wheel, a "color varies" key, and **varies** on its card. Anything still missing shows "not sourced."
- [ ] **AC2, a quiet source note.** The source lines on the page and the cards are 8px, faded to 55%, and sit at the bottom right.
- [ ] **AC3, labels fit their slices.** Each style name stays the same size on screen as you zoom. If it won't fit inside its slice, it shrinks a little, down to 72%, and if it still won't fit it hides until you zoom closer. Lengths are measured in the real font once the fonts load. All 15 main style names show at full view.

**Not in this card:** changing Grok's data file. The borrowed colors are worked out in `styles.js` (`COLOR_FROM`, `COLOR_VARIES`, `rangeFor`) with a reason for each.

## 3. Checks
- Unit tests: `tests/c18-style-map-fixes.test.js`.
- Browser check (not in `npm test`, since Playwright isn't a dependency): at 360, 390, 430 and 768px wide, a script zooms in steps of 1 to 8 on four areas and confirms the corners of every visible label lie inside its slice. Result: 0 spills in 104 checks, and with fitting turned off it flags 32 of 49 labels, which shows the check works. Script: `label-fit-check.cjs` in the project files (`beerscore/style-map/`).

## 4. Git flow
Branch `claude/project-thread-z52vab`, a pull request, then Derek merges. App v17, with no rules change.
