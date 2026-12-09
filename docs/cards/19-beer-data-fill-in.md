# Build card 19: fill in missing beer data (report, then patch PR)

*Drafted 2026-12-09. DRAFT, awaiting Derek's approval. Derek's choices: no schedule, run only when he checks in and says yes; report first, then a pull request (PR).*

## 1. What and why
When Derek asks, Claude finds beers added since the last run and looks up what's missing: flavor tags, IBU, ABV, style. Every value comes with a source link. Nothing is invented; if no source has it, the field stays blank. Claude can't write to your database, so approved values go into a small data file in the repo (a PR you merge), and the app shows them wherever you haven't entered your own.

## 2. Acceptance criteria
- [ ] **AC1, patch file.** `data/beer-fill-ins.json` holds entries by beer id: `{ "<beerId>": { "ibu": {"value": 45, "source": "https://..."}, "flavors": {...}, "abv": {...}, "style": {...} } }`. Missing fields are simply absent.
- [ ] **AC2, yours wins.** The app uses a fill-in only for a field the beer doc leaves blank. Anything entered by hand (including edits) always overrides it. Fill-ins are never written to Firebase.
- [ ] **AC3, display.** A filled-in value looks the same as an entered one, plus a small "from <site>" link in the detail view. No link row when nothing was filled in.
- [ ] **AC4, kept clean.** A test rejects a patch file with a value that breaks the same limits as card 15 (IBU whole number 0 to 150, at most 6 tags, tags only from `flavors.js`, ABV 0 to 70), an entry with no http(s) source, or an id that is not a beer.
- [ ] **AC5, no rules change.** `firestore.rules` is untouched, so there's no republish step.

**Not in this card:** scheduling, brewery details (the brewery map card already has its own lookup), tasting notes, changing ratings or scores.

## 3. How a run works (done by Claude, outside the app)
1. Read beers via the public Firestore REST API and compare against the last-run list (kept in `data/beer-fill-ins.json` as `lastRun`).
2. For each new beer with blanks, search the brewery site, Untappd, BJCP and Brewers Association. Accept a value only when a page says it. Flavor tags only from the 22-word list.
3. Post a report: beer, proposed value, source link, confidence. Derek approves, strikes items, or says no.
4. Claude opens a draft PR with only the approved entries. Derek merges (merging deploys).

Untappd scores and tags are unverified-quality; the report marks which source each value came from.

## 4. Git flow
Branch from fresh `main`, draft PR, review pass, Derek merges.

## 5. Done
- [ ] AC tests pass
- [ ] Review pass has no open issues
