# Build card 16: the Hunt List (PNW beers to try)

*Drafted 2026-12-05. Approved by Derek 2026-12-04 6:58 PM PT. Mockups (picked boards are marked PICKED): https://claude.ai/artifact/DNYLHyRRkR19rPcAY9hPk1*

## 1. What and why
A curated list of Pacific Northwest beers (from Grok) for Derek and Drew to work through together while traveling. It has a map, a list, and a page for each beer. A beer is checked off when it has a Beerscore rating. Progress is shared, never a contest.

## 2. Acceptance criteria
- [ ] **AC0, where it lives.** The bottom bar is **Beers · Rate · Hunt List**. Hunt List is highlighted on its screens, and its address starts `#hunt` so the phone's Back button works. A map icon button (with a label for screen readers, at least 44px) on the Beers list bar opens the rated-beers map at `#map`, and that map still works as in card 09.
- [ ] **AC1, the list file.** The list lives in the repo as one file, `data/hunt-list.json` (Grok commits it on its own branch with a pull request; Claude spot-checks that PR before Derek merges), with a `breweries` section and a `beers` section (Grok's spec). A test checks it: ids are unique, every beer's brewery exists, `similar` and `step_up` point to beers on the list, every flavor tag is in the card 15 vocabulary, state is WA, OR or ID, and `list` is `flagship` or `specialty`. A bad file fails the build instead of breaking the app.
- [ ] **AC2, the map (Map A).** Each brewery is a bottle cap showing its logo, or its initials when there's no logo. A cap is filled with ink once any of its beers is tried. Nearby caps stack into a pile showing how many breweries it holds, and they split apart when you zoom in. Tapping a cap shows the brewery and its beers in rank order, with a **HAD IT** sticker on tried beers. Each beer links to its page.
- [ ] **AC3, the list.** A **Map | List** switch. The list has a search box and a **By brewery | By beer** switch. By brewery (List A) shows one card per brewery with its beers in rank order. By beer (List C) shows beer cards in rank order with the rank number, ABV and style. Tried beers get the **HAD IT** sticker in both.
- [ ] **AC4, main list and specialty.** A **Main list ▾** switch on every Hunt List screen flips between the flagship list (the main one, shown first) and the specialty list. No progress bar and no tried count (Derek, 2026-12-04).
- [ ] **AC5, the beer page.** It shows the list and rank, name, brewery and city, flavor tags, description, style, ABV, IBU, Untappd score, awards, release info for specialty beers, three "If you liked this" beers, the step-up beer, and links to the brewery site, Untappd and the map. **Any blank field is left out:** no dash, no empty label, no empty section.
- [ ] **AC6, checking it off.** **Rate it in Beerscore** opens the rating flow for a Beerscore beer filled in with the name, brewery, style, ABV, IBU, flavor tags and a `huntId`. If a beer with that `huntId`, or with the same name and brewery, already exists, it opens that one instead of making a duplicate. If Beerscore doesn't have a location for that brewery yet, it saves the list's latitude and longitude, so no lookup is needed. A Hunt List beer counts as tried when its Beerscore beer has a rating from Derek or Drew. A guest rating never checks a beer off. **The database refuses** a `huntId` longer than 80 characters, and refuses a change to it by anyone but family.

**Not in this card:** pulling scores live from Untappd, route or trip planning, distance from you, filtering by flavor, and a "suggest the next beer" feature.

## 3. Decisions
- 2026-12-04 (Derek): the feature is called **Hunt List** everywhere in the app (it was "bucket list" while planning).
- 2026-12-04/05 (Derek): Map A, the bottle caps. List C for by beer, List A for by brewery with List C's **HAD IT** sticker. The beer page looks good. No progress bar and no tried count. Not a competition. Brewery logos with an initials fallback. The list is a static file in the repo, not in the database. A beer counts as tried once it's rated in Beerscore. Grok's own checklist and 1 to 5 rating are not used.
- **Depends on** card 14 (UI tweaks) and card 15 (flavor tags and IBU). Build it after both merge. It changes the rules (`huntId`), so Derek publishes them after merging.
- **New dependency, approved by Derek 2026-12-04:** Leaflet.markercluster 2.0.0 (supports the Leaflet 1.9.4 the app already uses) for the cap piles. The other option is to group by city ourselves with no add-on, which looks rougher when you zoom.
- **Logos:** downloaded once into the repo as small images. A broken or missing logo falls back to initials.
- The builder starts with a small sample `data/hunt-list.json` and swaps in Grok's file when it's ready.
- 2026-12-04 (Derek): **The bottom bar becomes Beers · Rate · Hunt List.** The Hunt List tab replaces the Map tab. The rated-beers map (card 09) stays as it is at `#map`, opened by a small map icon button on the Beers list bar, next to Sort and Filter. Its back link returns to the list.
- 2026-12-04 (Derek): **Only Derek's and Drew's ratings check beers off.** Guest ratings never do.

## 4. Git flow
Branch `feature/hunt-list`, a pull request (PR) when the tests pass, the review pass, then Derek looks and merges to `main` (merging is what deploys it).

## 5. Review pass
A fresh agent gets this card and the PR only. It checks each AC's tests and output, rules tests on the emulator, no secrets, that blank fields really leave no trace, and phone-size use (everything tappable is at least 44px).

## 6. Done
- [ ] All AC tests pass
- [ ] Review pass has no open issues
- [ ] Derek tried it on his phone and published the rules
- [ ] Merged to `main`
