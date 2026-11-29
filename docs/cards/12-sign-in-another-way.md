# Build card 12: Sign in another way

*Approved by Derek 2026-11-29 (email + password, email link added at his request; the name menu replaces the status text).*

## 1. What and why
Google sign-in isn't working on Drew's phone. A second way in gives him (or anyone family) a sign-in that doesn't depend on Google.

## 2. Acceptance criteria
- [ ] **AC1, the link.** The top right shows a name menu: family see their name (menu: Sign out); guests see the name they rate under, or "Sign in" (menu: Family sign-in, **Sign in another way**).
- [ ] **AC2, the form.** It opens a short form: email and password. Wrong details give a plain "That didn't match" message; nothing reveals whether the email exists. A "No password? Email me a sign-in link" option sends a link that signs in when opened on the phone.
- [ ] **AC3, family by ID.** Drew's new sign-in gets its own user ID. That ID is added to `firestore.rules` and `family.js` next to his Google ID, so either way in makes him Drew. **The database** treats both IDs as Drew and nobody else.
- [ ] **AC4, nothing new to steal.** No password, PIN or secret is stored in the app's code or the repo. Accounts are created by Derek in the Firebase console; there's no public "create account" button.

- [ ] **AC5, no status text.** The status line under the header is gone. Someone signed in but not on the family list finds **Show my ID** in the name menu, along with the app version.

Google sign-in stays. This is a second way in, not a replacement.

## 3. Decisions
- Derek picked **email + password** (2026-11-29).
- Derek does the console steps: Firebase → Authentication → Sign-in method → enable **Email/Password** (and Email link), then Users → **Add user** for Drew. A password and an email link for the same email give the same user ID.
- `firestore.rules` changes (Drew's second ID). Publish after merging.
- No new dependencies (it's part of the Firebase sign-in library already loaded).
