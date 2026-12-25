# MiniMe Implementation Plan

This plan owns current status and next steps. [Requirements](requirements.md)
define behavior, [concepts](concepts.md) describes the architecture and
[decisions](decisions.md) record accepted direction (goals: Decision 1).
Codex and Claude Code are verified hosts; OpenCode and GitHub Copilot are
supported (Decision 4). Python 3.14+ is required for the CLI and tests.

## Current state

- 28 reusable skills and 2 internal skills, installed at user level on all
  four host roots by `scripts/minime skills install --write`.
- Review applies generic slop checks plus layer profiles for Python,
  TypeScript/JavaScript, Ruby, Rails with ERB and agent skills/instructions;
  `review-eval` scores the installed reviewer on planted-defect fixtures, with
  a standard and a hard tier, and `--skill doc-check` scores
  `minime-doc-check` on planted stale-doc fixtures.
- In Claude Code, `minime-code-reviewer` and `minime-doc-check` (the diff audit
  that `minime-doc-sync` calls) run in forked subagents on Sonnet 5.5
  (Decision 14); other hosts run them inline on the session model.
- Intake and questions scale with one risk scale (Decision 16).
- One host-capability table (`HOSTS` in `scripts/minime`) drives install,
  audits, `review-eval` and hooks; a test adds a hypothetical host through it
  alone (REQ-011).
- A second Claude Code profile set up once with `CLAUDE_CONFIG_DIR` gets the
  same skills, hooks and transcript audit at every later install (Decision 21).
- User-level enforcement: the slop-scan git hook and the agent commit gate for
  Claude Code and Codex. These and skill installation are the only CLI writes,
  besides `review-eval --run`'s temporary folder.
- Data commit tier: a commit of paths a consuming repo marks with the
  `commit-data` git attribute skips the doc, scope, simplifier and review
  checks (Decisions 7/13). From its reinstall on 2026-11-28 to 2026-12-09, in
  the data-heavy consuming project, 117 of 120 data-only commits ran no check
  (the other 3 fell inside a full-tier commit's check sequence), mixed commits in
  gated sessions ran the checks, and the gate refused 6 commands that chained
  a `git log` or push after the commit, each retried alone on the next call.
  Accepted as met on 2026-12-09: the gate keeps its single exact shape.
- Claude Code question hooks (Decision 13) are in place: one question per
  choice-UI call, in the decision-prompt shape, and no prose question at the
  end of a MiniMe turn. A text option list at the end of a MiniMe turn is
  blocked too (Decision 19): from its install on 2026-11-20 to 2026-11-28,
  `transcript-audit` found no `prose-choice` or `prose-question`.
- A low-risk, in-repo, reversible next step that the plan, a checkpoint or an
  accepted work list named before the turn starts without a question
  (Decision 20); unrecorded steps and unsettled decisions are still asked.
- Fresh-session nudge (Decision 17): after a commit past about 300k tokens of
  context, or on the first prompt after more than an hour idle, a Claude Code
  hook recommends a handoff, `/clear` and `minime-orient`, never blocking. In
  its first week the share of Opus 5.5 cost above 300k context fell to 41.7%
  from 65.6% (Cost baseline) without raising the misfire counts.
- `transcript-audit` reports skill loads, token counts and observable contract
  misfires from local transcripts, excluding `review-eval` runs. Pricing and
  cost per gated commit are measured with the maintainer's local tooling, which
  is not published (Decision 10).
- Full test, lint, type, documentation and review gates must pass before every
  commit. Commands are in [the developer guide](development.md).

## Review baseline

All fixtures (standard and hard tiers), each host's default model and effort,
last matched on 2026-11-07:

| Host | Python defects | Agent-skills defects | Control false positives | Uncovered warning |
|---|---|---|---|---|
| Claude Code (Opus 5.5) | 13/13 | 7/7 | 0/3 | 1/1 |
| Codex (gpt-6.1-sol, medium) | 13/13 | 7/7 | 0/3 | 1/1 |

Later layers (both tiers), each host's default model and effort,
2026-12-24; the uncovered warning now uses a Go fixture:

| Host | TypeScript/JavaScript defects | Ruby defects | Rails/ERB defects | Control false positives | Uncovered warning |
|---|---|---|---|---|---|
| Claude Code (reviewer on Sonnet 5.5) | 12/12 | 12/12 | 12/12 | 0/6 | 1/1 |
| Codex | 12/12 | 12/12 | 12/12 | 1/6 | 1/1 |

Codex's false positive is the Ruby `hard-control-reports` control: a final
rule row ending in a lone `\r` is accepted. Each of five rounds on that control
raised a new, narrower edge case, so it was recorded instead of fixed again
(user decision, 2026-12-24).

Codex reviews sometimes hang until the timeout and pass on retry; run Codex
with `--timeout 300`.

Hard tier on a cheaper model:

| Host / model | Defects | Control false positives |
|---|---|---|
| Claude Code / Sonnet 5.5 | 6/6 | 0/1 |
| Codex / gpt-6-luna | 5/6 (missed `hard-buried-boundary`) | 1/1 (CSV formula injection, debatable) |

Budget configurations (Decision 2): on Claude Code the reviewer forks to Sonnet
5.5 whatever the session model, and found 20/20 defects across both tiers with
0/3 control false positives and 1/1 uncovered warning. On Codex the reviewer
runs on the session model; `gpt-6.1-sol` passes (table above), while
`gpt-6-luna` misses different defects from run to run and fails the pass
threshold, so a luna session weakens its own commit gate (README, Known
Limits).

`--skill doc-check` (both tiers) finds 8/8 planted stale lines with 0/2 control
false positives on Opus 5.5 and Sonnet 5.5 alike; these fixtures do not yet
tell the tiers apart.

The pass threshold is 100% detection, no false positives and every warning
shown. A defect the review finds anywhere blocks, so control projects must be
genuinely clean; repeat runs of one control can still differ between clean
and a borderline finding. Runs that hit a host limit exit non-zero and count
as `unparsed`; rerun those fixtures. The eval measures review misses on
synthetic cases, not how often agents write slop, so treat it as an instrument
for cost decisions: run it when the reviewer or a profile changes, or before a
routing change.

Cost and misfire baselines come from the maintainer's local transcripts; the
raw transcript and review reports are never committed (Decision 8), while the
plan records their aggregates. Compare runs of the same host over time; a
cheaper routing must not raise the misfire counts.

## Next implementation step

Continue the stack-profiles milestone with Vitest: a layer profile and
planted-defect fixtures, scored by `review-eval` on both verified hosts.
Write the controls against the profile, with narrowed inputs, before the
first scoring run.

## Cost baseline

The local cost tooling attributes each gated turn to its session model, the
main-context model that wrote most of its output. List price, subagents
included, 2026-11-01 to 2026-11-07, excluding one project without tests:

| Session model | Gated turns | Median per turn | Median per shell command |
|---|---|---|---|
| Claude Code, Opus 5.5 (Pro; Max after the Fable cap) | 59 | $2.27 | $0.120 |
| Claude Code, Fable 5.1 (Max) | 14 | $3.86 | — |
| Codex, `gpt-6.1-sol` (below the ~15-turn target) | 12 | $0.24 | $0.015 |

Compare cost per command as well as per turn: a turn that runs more checks
costs more without costing more per unit of work.

Misfires in MiniMe turns over the same window, excluding that project:
Claude Code `commit-unverified` 10 and `no-next-action` 3 in 65; Codex
`no-next-action` 1 and `commit-unverified` 0 in 55, 18 of them copies a resumed
session writes again.

Opus 5.5 cost by context size per request, Claude Code, all projects, in the
fresh-session nudge's first week (2026-11-17 to 2026-11-24): under 300k tokens
58.3%, 300k–600k 33.8%, over 600k 7.9%, against 34.4%, 37.9% and 27.8% from
2026-11-07 to 2026-11-14. Median cost per gated Opus 5.5 commit turn from
2026-11-16 to 2026-11-28: $3.03 over 236 turns (2026-11-07 to 2026-11-14:
$3.59), that project included, so not comparable with the table above. Claude
Code misfires in the nudge's first week: `commit-unverified` 91,
`no-next-action` 1, `prose-question` 0, against 119, 1 and 0 from 2026-11-10
to 2026-11-16.

## Open milestones

Run them in this order. Each milestone is accepted when its check passes, along
with the full project gates.

| Milestone | Goal | Acceptance |
|---|---|---|
| More stack profiles | Profiles and fixtures in order of recorded demand: sessions outside MiniMe and review-eval whose review reported the stack uncovered, recounted on 2026-12-20 over 2026-11-19 to 2026-12-17 (older transcripts had expired). TypeScript/JavaScript (28 sessions), Ruby and Rails (20) and ERB (8) are done (Review baseline); next Vitest (18). Layers under 15 sessions wait until the warnings show more: React (10) and Lua (2); unprofiled layers keep their `stacks.md` marker rows, and unmatched files such as Lua still warn by extension, so the warnings keep counting (Decision 11). | Each layer's fixtures meet the pass threshold on both verified hosts. |

## Candidate skill changes

Ideas from the public `compound-engineering-plugin` (`ce-plan`, `ce-brainstorm`)
that were not adopted with the inception interview rules. Each goes through
`minime-course-correction-triage` before any edit, must add no lookup or
subagent, and has no evidence yet that it improves quality.

- Considered-and-not-built record (check first): build an unrequested guard
  only when its absence causes harm nobody would catch in time or adding it
  later is expensive; list each rejected concern as a one-line non-goal. Check
  overlap with `minime-design-simplifier` and `minime-code-reviewer`; at most
  three lines.
- Open-ended fact-finding questions: ask facts only the user knows without
  invented options. Conflicts with Decision 13; needs a user decision.
- Two "you decide" answers in a row: state the default and record it as an
  assumption. Likely covered by `minime-decision-prompt` "Default if no reply";
  confirm before adding.
- Duplicate-tool check in inception: ask what existing tools the user knows
  of and mark the answer unverified.

## Candidate install changes

User requests, not scheduled. Each goes through
`minime-course-correction-triage` before any edit.

- Link instead of copy where no host needs a copy: Codex needs regular files
  and `agents/openai.yaml` (code comment in `HOSTS`; not re-tested since), and
  Claude Code needs the fork frontmatter on `minime_context: fresh` skills.
  Every other installed `SKILL.md` is byte-identical to its source (checked
  2026-11-10), so Claude Code's other skills and all OpenCode and GitHub
  Copilot skills could be symlinks into the clone, letting `git pull` update
  them. First verify that each of those hosts loads symlinked skills; then the
  installer must link them and `host-registration-audit` must accept the
  links, which it now blocks on every root. New, renamed or forked skills
  still need `skills install --write`.
- OpenCode may list every skill twice: the installer writes to
  `~/.config/opencode/skills`, and a code comment in `HOSTS` says OpenCode
  also reads `~/.claude/skills`. Check OpenCode's skill discovery against its
  documentation first; if it reads both, stop installing one of them for
  OpenCode and update the host table, README and CLI reference.
- Remove deleted skills: `skills install --write` updates and creates but never
  removes a host copy of a skill that left the catalog, so after a `git pull`
  those copies stay installed. Check what `host-registration-audit` reports for
  them first. Found 2026-12-09, when two skills were deleted by hand.
- Per-project install (for example `<project>/.claude/skills`): not supported.
  It puts MiniMe files in a consuming repo, which Decision 3 and REQ-002
  forbid, so it needs that decision changed first. Today
  `skills install --skills-root` accepts any existing folder, including one
  inside a project, and maps it to a host by path suffix; nothing refuses it.

## Plan maintenance

Update status, the next step and open milestones in the same commit as the
implementation. Remove a milestone when it is done; its result belongs in the
current-state list above. Keep only what continuing work needs: a newer
measurement replaces its baseline, and git history holds achieved items and
past measurements. Change decisions in place in
[decisions](decisions.md). No separate state pin or traceability matrix is
used.

Costing and evaluation track the hosts' published models and must be
refreshed when they change: add a new model's published list price to the
maintainer's local cost tooling (its unpriced-models line is the signal; never
guess a price), and when a verified host's default or
budget model changes, rerun the review-eval baseline on it and update the
baseline tables above (Decisions 9 and 14).
