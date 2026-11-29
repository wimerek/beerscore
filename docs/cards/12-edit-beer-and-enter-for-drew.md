# Build card: edit a beer's details, and enter a rating for each other

*Drafted 2026-11-28 for Derek's approval.*

## 1. What and why
Typos in a beer's name or brewery are stuck once saved. And Drew's first ratings (Deep Seek, Citra IPA) need to go in while he can't sign in himself; today the database only lets each person enter their own rating.

## 2. Acceptance criteria
- [ ] **AC1, Edit details.** On a beer's page, Derek or Drew sees **Edit details**: name, brewery, style and ABV, with the same checks as Add a beer. Saving updates the list, the detail view and (if the brewery changed) the map card. Guests don't see it.
- [ ] **AC2, kept clean.** **The database refuses** a details edit from a guest or stranger, any change to other fields (scores, Reveal, who added it, when), and bad values (empty name or brewery, text over 80 characters, ABV outside 0 to 100).
- [ ] **AC3, enter for each other.** In the rating form, Derek can choose "Rating for: Derek / Drew" (and Drew the same). A rating entered for the other person is saved as theirs, with a small "entered by Derek" note on it, and counts in their score. They can still edit or delete it later.
- [ ] **AC4, kept honest.** **The database refuses** a rating "for Drew" from a guest or stranger, and a rating whose "entered by" isn't the person signed in.

**Not in this card:** moving Drew's earlier guest ratings to his name (Derek can delete those with the existing Delete).

## 3. Decisions this card depends on
- `firestore.rules` changes (beer updates; ratings gain an optional `enteredBy`). Derek publishes the rules after merging.
- No new dependencies.

## 4. After merging
Derek opens Deep Seek and Citra IPA, picks "Rating for: Drew", and enters Drew's four scores (Deep Seek 5/7/6/5 = 58, Citra 4/3/4/4 = 37). For his own, he uses Edit on his seed rating to add the breakdown (Deep Seek 6/6/6/7 = 61, Citra 6/3/6/5 = 50).
