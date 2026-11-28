# Build card: the Screen Print look

*Filled 2026-11-28. Approved by Derek 2026-11-28. Source: the Beerscore design brief and the Print 2 and Combo mockups.*

## 1. What and why
Make Beerscore look like a screen-printed retro beer label instead of a generic app. The logo is not part of this card.

## 2. Acceptance criteria
- [x] **AC1, the look.** Cream paper (#F4ECDD), ink outlines (2.5px #1E2A22), hard 4px offset shadows, square corners. Fraunces headings and DM Sans body text. Header: "Beerscore" wordmark, "EST. 2026", and an ink rule over a split orange and green rule. The detail view, forms, photos and map card get the same treatment. One light theme.
- [x] **AC2, list rows.** Each row is an outlined card with the thumbnail (or an empty can placeholder), the name, "brewery · style", and two glasses: Derek's (green) on the left, Drew's (orange) on the right, each filling on a 10 to 100 scale with the number under it. Before Reveal both glasses are empty with "?". No "who won" line.
- [x] **AC3, sort and filter.** One line under search: the count ("3 beers") and "Sort: Score" and "Filter" text buttons, which open one bottom sheet (Sort: Score, Newest, Name A to Z; Show: All, Revealed, Hidden, Not rated by me; Done). An active filter shows as a chip that clears it. Choices are still remembered (card 03).
- [x] **AC4, bottom bar.** Beers, a raised bottle-cap Rate button (orange crimped cap, cream center, green plus) that twists when tapped and opens Add a beer, and Map (shown, wired up in card 09). Touch targets are at least 44px.
- [x] **AC5, snap sliders.** Each category is a slider from 1 to 10 in half steps, with the value shown big beside the label. A slider counts only once it's been moved, so a rating still needs all four.
- [x] **AC6, rolling Reveal.** When Reveal happens while you watch, Derek's and Drew's big scores roll like an odometer and settle in about a second, Drew's a beat after Derek's. Phones with "reduce motion" on skip the roll.

**Not in this card:** the logo and home-screen icon, dark mode (Night Shift), the map page (card 09).

## 3. Decisions this card depends on (2026-11-28)
- New dependency (approved): Fraunces and DM Sans from Google Fonts. Offline, the app falls back to Georgia and the system font.
- No dark mode for now: phones set to dark still see cream.
- The list shows Derek's and Drew's latest totals; family and combined scores stay on the detail view.

## 4. Git flow
Branch `feature/screen-print`, then a PR when the tests pass, then the review pass, then Derek looks, then Derek merges to `main`. No rules change.

## 5. Review pass
A fresh agent gets this card and the PR only: each AC's tests and output, no secrets, phone-size use, accessibility (contrast, 44px targets, labels).

## 6. Done
- [x] All AC tests pass
- [ ] Review pass has no open issues
- [ ] Derek and Drew like it on their phones
- [ ] Merged to `main`
