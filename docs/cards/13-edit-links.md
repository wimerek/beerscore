# Build card 13: small "edit" links

*Approved by Derek 2026-11-29 (without "Rating for: Drew"; Drew enters his own).*

## 1. What and why
Some things can't be fixed after saving (a beer's name or brewery), and the ones that can use big boxed buttons. Every fix should be a quiet text **edit** next to the thing it changes.

## 2. Acceptance criteria
- [x] **AC1, beer details.** On a beer's page, family sees **edit** beside the name. It opens name, brewery, style and ABV with the same checks as Add a beer. Saving updates the list, the detail view and the map.
- [x] **AC2, ratings.** Your own rating's Edit and Delete become small text links (**edit** · **delete**). Same behavior as now.
- [x] **AC3, guest ratings.** The "Counts" checkbox on a guest rating becomes a text toggle: **counts** / **doesn't count**, tap to switch. Family only, same as now.
- [x] **AC4, the rest.** "Wrong place? Fix it" on the map card and the photo delete become text links too (**edit location**, **delete**).
- [x] **AC5, kept clean.** **The database refuses** a beer-details change from a guest or stranger, a change to anything other than name, brewery, style and ABV (scores, Reveal, who added it, when), and bad values (empty name or brewery, over 80 characters, ABV outside 0 to 100).
- [x] **AC6, still tappable.** Every text link is at least 44px tall to tap.

## 3. Decisions
- `firestore.rules` changes (beer details can be updated by family). Publish after merging.
