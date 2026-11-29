# Tests

One test file per acceptance criterion: `ac*` files for card 01, `c02-*` for card 02, `c03-*` for card 03, `c04-*` for card 04.
Every file loads the real `firestore.rules` into the Firebase emulator, with
test user IDs standing in for Derek's and Drew's (see `helpers.js`). AC4 and
AC5 attack the rules directly: each "refuses" test expects the database itself
to say no.

Run everything with `npm test`. It starts the Firestore and Auth emulators,
runs Vitest, then shuts them down. It needs Node.js and Java installed.

| File | Criterion |
|---|---|
| `ac1-add-beer.test.js` | AC1, add a beer |
| `ac2-rate-beer.test.js` | AC2, rate a beer (weighted total) |
| `ac3-scores.test.js` | AC3, family and combined scores |
| `ac4-counts-switch.test.js` | AC4, Counts switch (hits the security rules) |
| `ac5-guests-signin.test.js` | AC5, guests and sign-in (hits the security rules) |
| `c02-ac1-blind.test.js` | Card 02 AC1, blind entry (hidden in the app) |
| `c02-ac2-reveal.test.js` | Card 02 AC2, Reveal button (hits the security rules) |
| `c02-ac3-after-reveal.test.js` | Card 02 AC3, scores after Reveal |
| `c02-ac4-late.test.js` | Card 02 AC4, late ratings |
| `c02-ac5-old-beers.test.js` | Card 02 AC5, beers from before card 02 |
| `c02-ac6-list.test.js` | Card 02 AC6, list score |
| `seed.test.js` | Setup step 7, seed loading |
| `c03-ac1-sort.test.js` | Card 03 AC1, sort |
| `c03-ac2-filter.test.js` | Card 03 AC2, search and filter chips |
| `c03-ac3-prefs.test.js` | Card 03 AC3, choices stick |
| `c03-ac4-install.test.js` | Card 03 AC4, installable (manifest, icons, service worker) |
| `c04-photos.test.js` | Card 04 AC1–AC4, photos (AC2 and AC3 hit the security rules) |
| `c05-edit-delete.test.js` | Card 05 AC1–AC3, edit and delete ratings (AC1 and AC3 hit the security rules) |
| `c06-thumbnails.test.js` | Card 06 AC1–AC4, list thumbnails (AC4 hits the security rules) |
| `c07-brewery-map.test.js` | Card 07 AC1–AC4, brewery map card (AC4 hits the security rules) |
| `c08-screen-print.test.js` | Card 08 AC1–AC6, Screen Print look (helpers plus file guards; the look is checked in the browser) |
| `c09-map-page.test.js` | Card 09 AC1–AC5, map page with all the pins (helpers plus file guards; no rules change) |
| `c10-drew-logo-signout.test.js` | Card 10 AC1–AC3, Drew is family, the logo, a quieter Sign out (the family rules tests cover the rules) |
| `c12-sign-in-another-way.test.js` | Card 12 AC1–AC5, name menu, email and password, email link |
| `c13-edit-links.test.js` | Card 13 AC1–AC6, edit beer details and text links (AC5 hits the security rules) |
