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
  idle nudge, so the plan's next step says that instead of adding logging.
  Follow-up trigger: a second deferred reflection.
- Dropping the post-commit menu left the nudge milestone describing the Stop
  hook as shared with it, and the doc-sync gate on that commit missed it →
  fixed the plan text. Follow-up trigger: a second missed stale
  cross-reference; then add a planted `doc-check` fixture for it.
