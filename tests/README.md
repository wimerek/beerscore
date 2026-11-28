# Tests

One test file per acceptance criterion in `docs/cards/01-add-and-rate.md`.
The AC files are placeholders (`test.todo`) until card 01 is built.
`rules-smoke.test.js` proves the tools work: it runs against the real
`firestore.rules` in the Firebase emulator.

Run everything with `npm test`. It starts the Firestore and Auth emulators,
runs Vitest, then shuts them down. It needs Node.js and Java installed.

| File | Criterion |
|---|---|
| `ac1-add-beer.test.js` | AC1, add a beer |
| `ac2-rate-beer.test.js` | AC2, rate a beer (weighted total) |
| `ac3-scores.test.js` | AC3, family and combined scores |
| `ac4-counts-switch.test.js` | AC4, Counts switch (hits the security rules) |
| `ac5-guests-signin.test.js` | AC5, guests and sign-in (hits the security rules) |
