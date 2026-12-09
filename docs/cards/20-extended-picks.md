# Build card 20: extended picks ("More to try") on the Hunt List brewery cards

*Drafted 2026-12-09 with Derek's approval to build it (Grok). Data comes from the rule-based rebuild; the app only reads it.*

## 1. What and why
Each brewery card on the Hunt List can show up to 10 more beers under a divider, as a taproom sampler guide: beers beyond the list picks that are worth ordering on a visit, in light-to-dark order, each with small chips saying why it's there.

## 2. Acceptance criteria
- [ ] **AC1, the data.** `data/hunt-list.json` may carry `extended_beers` (a list) and `extended_ids` (brewery id to ordered list of extended pick ids). A test rejects: a duplicate id or an id that is a main-list beer, a pick that is a main-list beer (same Untappd page), a missing brewery, more than 10 picks for a brewery, more than 3 in one style family, an Untappd score under 3.60 or under 500 ratings, a reason or availability outside the allowed words, a pick marked verified with fewer than 3 check-ins last month, a pick out of sampler order, or a pick not listed in `extended_ids`. Both keys are optional.
- [ ] **AC2, the card.** On the Main list, each brewery card shows, after its beers, a dashed divider headed "More to try · light to dark", then the extended picks in sampler order. Each shows name, style · ABV and chips (reason, availability, and "Not checked" when its check-ins weren't verified). A brewery with no extended picks shows no divider. On Specialty, the divider shows only for a brewery with no Main list beer, so picks never appear twice.
- [ ] **AC3, links.** Extended picks aren't on the list, so each links to its Untappd page (https only, new tab, `noopener noreferrer`); with no link it is plain text. Nothing marks it as tried.
- [ ] **AC4, small.** Same card style as the Hunt List: rows at least 52px tall, chips use the existing `.tag` look.

**Not in this card:** searching or filtering extended picks, beer pages for them, rating them from the card.

## 3. Decisions
- Rules (Grok's rebuild): Untappd 3.60 or more and 500+ ratings; not out of production; at least 3 Untappd check-ins in the last month (otherwise dropped, or kept and marked "Not checked" when the fetch budget ran out); series and vintages collapsed into the most-rated entry; at most 3 per style family; at most 10 per brewery; core year-round beers first, then new beers, then by rating and popularity.
- Sampler order is light to dark by the style's midpoint color (SRM) from `beer-styles.json`; `sampler_basis` says whether it came from the style, from the style family's median, or is unknown.
- Reasons: core, new, top_rated, style_gap, crowd_favorite. Availability: year-round, seasonal, annual, limited, or blank when unknown.

## 4. Git flow
Branch `grok/cap3-and-extended-picks`, a pull request, Derek looks and merges (merging deploys). No rules change.
