# Build card: brewery map card

*Filled 2026-11-28. Approved by Derek 2026-11-28 (map card in the detail view, no separate map page).*

## 1. What and why
Seeing where a beer comes from is half the fun, especially for beers from far away.

## 2. Acceptance criteria
- [x] **AC1, find the brewery automatically.** When a beer's detail view opens and its brewery has no saved location, the app looks it up in Open Brewery DB (free, no key) and saves the location once per brewery. "block 15" and "Block 15" share one location. If Open Brewery DB knows the city but not the exact spot, the city is looked up instead.
- [x] **AC2, type it when it isn't found.** If there's no match (most breweries outside the US), anyone can type "city, country" or just a country (for example "Japan"), which is looked up with OpenStreetMap's free place search.
- [x] **AC3, map card.** The detail view shows a small map with a pin at the brewery and the place name under it. The zoom depends on how precise the location is: a brewery or city (Bellingham) shows about state or region level (zoom 8); a region or country ("Japan") fits the whole region or country. It never zooms to street level.
- [x] **AC4, kept clean.** **The database refuses** a location outside real latitudes and longitudes, long place text, unknown fields, an unknown precision or source, a malformed outline, and overwriting a saved location. Derek or Drew can fix a wrong location by typing the right place (an automatic match can never replace a saved one, so the fix sticks); guests and strangers can't.

**Not in this card:** a separate all-breweries map page, pins colored by score, tapping the map to place a pin, and barcode scanning (dropped).

## 3. Decisions this card depends on (2026-11-28)
- New dependency (approved): the Leaflet map library 1.9.4 from cdnjs, loaded only when a map card is shown, with OpenStreetMap tiles.
- Lookups use Open Brewery DB and OpenStreetMap's Nominatim place search, both free with no key. Only the brewery name or the typed place is sent.
- Locations live in a `breweries` collection, one document per brewery, named by the tidied brewery name.
- On a phone, one-finger dragging the map is off so the page still scrolls; the + and − buttons zoom.

## 4. Git flow
Branch `feature/brewery-map`, then a PR when the tests pass, then the review pass, then Derek looks, then Derek merges to `main`. Publish `firestore.rules` after merging.

## 5. Review pass
A fresh agent gets this card and the PR only: each AC's tests and output, no secrets, the rules really refuse the AC4 cases, phone-size use.

## 6. Done
- [x] All AC tests pass
- [ ] Review pass has no open issues
- [ ] Derek sees the Block 15 map on his phone
- [ ] Merged to `main`
