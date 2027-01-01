# Build card 23: guests can't add beers; Derek and Drew can delete one

*Requested by Derek 2026-12-31, after a guest added a Coors Light as a joke.*

## 1. What and why
Guests rate beers; only Derek and Drew decide which beers are on the list, and can remove one that shouldn't be.

## 2. Acceptance criteria
- [x] **AC1, guests can't add a beer.** A guest still sees the Rate cap and "Add a beer", but gets "Nice try. This is why we can't have nice beers." instead of the form. The same happens on the Hunt List for a beer that isn't in Beerscore yet. **The database refuses** a guest or stranger creating a beer.
- [x] **AC2, delete a beer.** Derek or Drew opens **edit** on a beer and taps **delete beer**. After a confirmation, the beer, its ratings (all of them), photos and thumbnail are gone. **The database refuses** a guest or stranger doing this.
- [x] **AC3, card 05 still holds.** Derek still can't delete Drew's rating on its own, and the reverse.

**Not in this card:** limiting guest photos or guest ratings.

## 3. After merging
Publish `firestore.rules` in the Firebase console.
