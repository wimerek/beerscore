# Tests

One test file per acceptance criterion in `docs/cards/01-add-and-rate.md`.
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
