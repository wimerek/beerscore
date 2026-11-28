# Beer Ratings: repo setup plan

*2026-11-28. Nothing here is created until Derek approves each step marked ⛩ (a decision gate).*

> **Status (2026-11-28):** Step 1 done (repo renamed to `beerscore`; the app will live at `wimerek.github.io/beerscore`). Step 2 done (Firebase project `beerscore-d548a`, Spark plan, Firestore in production mode, Google sign-in on, `wimerek.github.io` authorized). Step 3 moved after card 01, because the family user IDs only exist once Derek and Drew have signed in through the app. Step 4 is this skeleton.

## How the pieces fit

```
 Derek / Drew / guests (phone browser, installed PWA)
            │  loads the app from
            ▼
 GitHub Pages ◄── publishes whatever is on `main`
            │  app talks to
            ▼
 Firebase:  Auth (Derek + Drew sign in with Google)
            Firestore database + security rules  ◄── the real lock
```

**How a change moves:**

```
feature branch ─► tests pass ─► PR ─► review pass ─► Derek looks ─► merge to main ─► live on Pages
                  (builder)           (fresh agent)   (UAT on phone)   ⛩ Derek
```

Merging to `main` **is** deploying. There's no separate deploy step, so the merge gate is the deploy gate.

## Steps

1. **⛩ Create the repo**, `wimerek/beerscore`, public (Derek chose public 2026-11-28). Derek clicks "New repository" on GitHub himself, which is a good first git step, and it gets a README.
2. **⛩ Create the Firebase project** on the free Spark plan, which needs no credit card. Turn on Firestore, then Authentication with the Google provider, and add `wimerek.github.io` as an authorized domain. That takes about 15 minutes, and Claude walks him through it.
3. **Record who "family" is.** After Derek and Drew each sign in once, copy their two user IDs into the security rules. This is how the database knows who can flip Counts.
4. **Repo skeleton (the first PR):**
   - `docs/cards/`: the template and card 01
   - `firestore.rules`: the security rules
   - `firebase-config.js`: the public-safe config (the "street address")
   - `tests/`: one test file per AC
   - `.gitignore`: blocks `.env`, `*service-account*.json`, and `node_modules/` so real secrets can't be committed by accident
5. **⛩ Add dependencies.** That's two dev tools, which only the builder uses and which never ship to phones. The first is **Vitest**, which runs the tests. The second is the **Firebase emulator**, a fake local copy of Firebase that lets the AC4 and AC5 tests attack the rules without touching real data.
6. **Turn on GitHub Pages:** Settings, then Pages, then deploy from `main`. The app is plain files with no build step.
7. **Load the seed data** (Deep Seek and Citra IPA) once the rules are in place.

## Phases
1. Add a beer and rate it (card 01)
2. Blind entry and the Reveal button
3. Beer photos
4. ~~Barcode scan and lookup~~ (dropped by Derek 2026-11-28; out of scope)
5. *Nice-to-have, last:* wrap the PWA as an Android app (Capacitor or a Trusted Web Activity) to learn the Android build, sign, and install process. A full native app stays out of scope.

## Deliberately skipped until something hurts
Separate dev and prod environments, CI (automatic test runs on GitHub), branch protection, and multi-agent setups.
