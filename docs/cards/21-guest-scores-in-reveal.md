# Build card 21: guest scores in the Reveal, and clearer score names

*Asked for by Derek 2026-12-20.*

## 1. What and why
The Reveal can show each guest's score on request. The two big scores are renamed: "Drew + Derek" (was Family) and "All scores" (was Combined, which includes guests whose Counts switch is on).

## 2. Acceptance criteria
- [ ] **AC1.** The Reveal and the beer detail page label the scores "Drew + Derek" and "All scores"; the words "Family" and "Combined" no longer appear there.
- [ ] **AC2.** When a beer has guest ratings, the Reveal shows a "Show guest scores" link, closed by default. Tapping it lists each guest's name and score (marked "not counted" if Counts is off); tapping again hides them.
- [ ] **AC3.** With no guest ratings, no such link appears.

**Not in this card:** changing how the scores are calculated; no rules change.

## 3. Git flow
Branch `claude/project-thread-flcfdp`, pull request, Derek merges (App v20).
