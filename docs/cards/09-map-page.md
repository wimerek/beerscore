# Build card: map page with all the pins

*Filled 2026-11-28. Approved by Derek 2026-11-28.*

## 1. What and why
The detail view shows one brewery. A map of every brewery we've tried shows how far our beers have traveled, and makes "what did we have from there?" one tap.

## 2. Acceptance criteria
- [x] **AC1, the Map tab.** The Map tab in the bottom bar opens the map page and is highlighted there. The address ends in `#map`, so the phone's Back button works. The Beers tab returns to the list.
- [x] **AC2, every brewery once.** One pin per brewery with a saved location, however many beers came from it. The map fits all the pins without zooming past state or region level (zoom 8); with a single pin it frames it like the map card does.
- [x] **AC3, tap a pin.** Tapping a pin shows the brewery's name and place, and each of its beers with Derek's and Drew's scores. Before Reveal a score shows "?", and a person who hasn't rated shows "–", the same as the list. Tapping a beer opens its detail view, and that view's back link returns to the map.
- [x] **AC4, not on the map yet.** Breweries with no saved location are listed under the map as "Not on the map yet", each linking to one of its beers, where the location gets looked up or typed in.
- [x] **AC5, the look.** Pins are ink-outlined orange dots in the Screen Print style, at least 44px to tap, and reachable with the keyboard.

**Not in this card:** pins colored by score, clustering, looking up locations from the map page itself, and any database or rules change.

## 3. Decisions this card depends on (2026-11-28)
- No new dependencies: it reuses Leaflet 1.9.4 and the OpenStreetMap tiles from card 07.
- No `firestore.rules` change, so nothing to publish after merging.
- Built on top of the Screen Print look (card 08).

## 4. Git flow
Branch `feature/map-page`, then a PR when the tests pass, then the review pass, then Derek looks, then Derek merges to `main` (after card 08).

## 5. Review pass
A fresh agent gets this card and the PR only: each AC's tests and output, no secrets, phone-size use.

## 6. Done
- [x] All AC tests pass
- [x] Review pass has no open issues
- [ ] Derek sees all the pins on his phone
- [ ] Merged to `main`
