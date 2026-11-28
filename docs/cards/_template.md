# Build card: <feature name>

*One card per feature. Fill sections 1–3 before any code is written. Lives in the repo at `docs/cards/`.*

## 1. What and why
One or two sentences: what the feature does, and why we want it.

## 2. Acceptance criteria (3–5)
Each one is checkable: yes or no, no judgment calls. Each becomes at least one automated test.

- [ ] AC1: Given <starting situation>, when <someone does X>, then <this happens>.
- [ ] AC2:
- [ ] AC3:

**Not in this card:** what we're deliberately leaving for later, so nobody builds it early.

## 3. Decisions this card depends on
Anything settled for this feature (with the date), so the builder doesn't guess.

## 4. Git flow
- Branch: `feature/<short-name>`
- Builder opens a pull request (PR) when the tests pass.
- Review pass (section 5), then Derek looks, then Derek merges to `main`.
- Skip all this for one-line fixes: commit straight to `main`.

## 5. Review pass
A fresh agent that didn't build it gets only this card and the PR. It reports:
- Does each AC have a test, and does that test pass? (Evidence: the test output, not "looks fine.")
- Basic security: no secrets in the code, database rules don't let strangers delete or overwrite data.
- Anything broken or confusing when used on a phone.

## 6. Done
- [ ] All AC tests pass
- [ ] Review pass has no open issues
- [ ] Derek tried it on his phone
- [ ] Merged to `main`
