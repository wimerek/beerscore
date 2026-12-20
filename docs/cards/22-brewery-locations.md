# Build card 22: sourced brewery location overrides

*Drafted 2026-12-20. DRAFT, awaiting Derek's approval of the card (he chose "build a locations file" on the thread).*

## 1. What and why
Brewery pins live in Firebase and only a signed-in Derek or Drew can change them. A few pins are city-center guesses (Fremont, Elysian, Aslan) or region-level (YOHO). This adds `data/brewery-locations.json`: sourced, street-level points that the map uses instead of the stored guess. Nothing is written to Firebase, and a pin you set by hand with "Fix it" at street level always wins.

## 2. Acceptance criteria
- [ ] **AC1, file.** `data/brewery-locations.json` holds entries by brewery key (the same key the map uses, e.g. `fremont-brewing`): `{ lat, lng, place, address, source }`. Source must be an http(s) link to a page that states the address.
- [ ] **AC2, used by the maps.** The beer detail map and the all-pins map use an override when the stored pin is only city or region precision. A stored `point`-precision pin is left alone.
- [ ] **AC3, first entries.** Fremont (1050 N 34th St, Seattle), Aslan (1330 N Forest St, Bellingham), Elysian (1221 E Pike St, Seattle) and YOHO (Nagakura, Karuizawa, Nagano). Coordinates come from OpenStreetMap's place search for the address.
- [ ] **AC4, kept clean.** A test rejects an entry with out-of-range lat/lng, a missing source, or a key no beer uses. Spelling variants of one brewery ("Block 15" and "Block 15 brewing Co.") are not touched here.
- [ ] **AC5, no rules change.** `firestore.rules` is untouched. New files are in the service worker cache and App v bumps.

**Not in this card:** Beach Cut and Silver City (addresses not confirmed), and spelling fixes (Derek edits the beers).

## 3. Git flow
Branch from fresh `main`, draft PR, Derek merges.
