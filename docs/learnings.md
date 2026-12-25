# MiniMe Learnings

This file records actions taken on reflection findings and on observed skill
gaps (REQ-001, REQ-006), with the rationale. Findings that need no action
leave no trace. Remove an entry once the skill, test or document it changed
fully carries the lesson.

## Entry shape

```text
## YYYY-MM-DD — Title

Context: <one sentence on session scope>

Action taken:
- Finding → what was done + why.
```

Follow-up trigger: if two entries show the same failure class, route the fix
through `minime-generalize-skill` for reusable skill changes or through the
relevant project-guide/plan skill for local workflow changes.

Entries must follow Decision 8: no names or paths of other projects, no
personal data, no transcript excerpts.

## 2026-10-16 — Commit gate blocks commits in scratch repos

Context: setup commits in throwaway scratch repos during review-eval work.

Action taken:
- The agent commit gate also blocks setup commits in throwaway scratch repos.
  Worked around by staging instead of committing; follow-up trigger: a
  second occurrence.

## 2026-11-20 — Reflection and a prerequisite left in a local checkpoint

Context: publish prep and fixes from the peer report (five commits); the
reflection was deferred to the next session.

Action taken:
- The session ended with its reflection and a measurement prerequisite (idle
  nudge logging) recorded only in the git-ignored checkpoint → reflected in
  the next session. A probe showed the transcript already records each
  idle nudge, so the plan's next step said that instead of adding logging.
  Follow-up trigger: a second deferred reflection.
- Dropping the post-commit menu left the nudge milestone describing the Stop
  hook as shared with it, and the doc-sync gate on that commit missed it →
  fixed the plan text. Follow-up trigger: a second missed stale
  cross-reference; then add a planted `doc-check` fixture for it.

## 2026-11-28 — An exact-shape gate measured against real commands

Context: measured the three installed milestones and fixed the data tier
(two commits).

Action taken:
- The data tier accepted only the documented commit shapes, and agents'
  habitual ones (apostrophe joins, several `-m`, quoted heredocs) cost 21
  retries in its first week → replayed the refused commands against the
  gate's pattern and widened it to the shapes the shell cannot expand.
  Follow-up trigger: the next gate that accepts only listed command shapes;
  replay a week of real commands of that kind against it before install.
- The nudge's cost check needed a one-off context-size script → kept in the
  maintainer's local tooling, so its re-measurement uses the same method.

## 2026-12-24 — Control fixtures drew real findings until their input was narrowed

Context: built the TypeScript/JavaScript profile and its fixtures, scored on
both verified hosts.

Action taken:
- Controls written as "clean" drew blocking findings for several rounds, most
  of them real (unchecked input, overflow, a non-atomic save) and some from
  the new profile itself (non-null `!`, casts) → controls now restrict their
  input domain in the base (a SKU pattern) and were checked against the
  profile. Follow-up trigger: the next layer's controls; apply its profile to
  them and narrow their inputs before the first scoring run.
- The Ruby and Rails controls, written that way, still drew narrower Codex
  findings on the largest control for five rounds → stop after a set number of
  rounds and record the remainder in the plan (user decision, 2026-12-24).
- The Vitest controls, also written that way, drew fair findings on an
  uncleaned temporary file, a key/SKU mismatch and a test that missed a
  boundary → fixed them, then mutated the control code and closed the seven
  gaps its tests missed; the rescored controls were clean on both hosts.
  Follow-up trigger: the next layer's controls; mutate them before the first
  scoring run.
- Codex reviews hung until the 15-minute timeout and passed on retry → the plan
  says to run Codex with `--timeout 300`.
