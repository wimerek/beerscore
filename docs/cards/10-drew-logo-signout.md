# Build card: Drew joins, the logo, a quieter Sign out

*Filled 2026-11-28. Asked for by Derek 2026-11-28 (three small asks batched into one card).*

## 1. What and why
Drew has signed in once, so his ID can replace the placeholder and he counts as family. Drew's logo pick (the bottle cap with the leaves) becomes the app icon and sits beside the wordmark. Sign out was a big boxed button; it becomes a small text link.

## 2. Acceptance criteria
- [x] **AC1, Drew is family.** Drew's sign-in ID is in `firestore.rules` and `family.js` (they match), and the placeholder is gone. **The database** treats Drew's ID as Drew (the existing family rules tests keep covering what family can and can't do).
- [x] **AC2, the logo.** Logo option 2 (bottle cap, leaves at the bottom) is the app's home-screen icon at 192 and 512 px, with padded "maskable" versions so Android's round icon doesn't clip the cap's teeth, and a 44px version left of the Beerscore wordmark. Its background matches the app's cream. Works offline (cached by the service worker).
- [x] **AC3, a quieter Sign out.** After signing in, Sign out is small text with no box, at the right of the header, and still a 44px tap target. Family sign-in keeps its button.

**Not in this card:** a redrawn (vector) logo, changing the bottle-cap Rate button.

## 3. Decisions this card depends on (2026-11-28)
- The logo comes from Canva's preview image (447 px), because the container can't reach Canva's download server. The 512 px icon is scaled up slightly from it.
- **`firestore.rules` changes**, so Derek publishes it in the Firebase console after merging.

## 4. Git flow
Branch `feature/drew-logo-signout`, then a PR when the tests pass, then the review pass, then Derek looks, then Derek merges to `main` and publishes the rules.

## 5. Review pass
A fresh agent gets this card and the PR only: each AC's tests and output, no secrets, phone-size use.

## 6. Done
- [x] All AC tests pass
- [x] Review pass has no open issues
- [ ] Merged to `main`, rules published
- [ ] Drew signs in and is greeted as Drew
