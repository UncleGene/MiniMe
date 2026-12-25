# MiniMe

MiniMe is a library of engineering skills for AI coding agents. You install it
once for your user account, and every project you open in Codex, Claude Code,
OpenCode or GitHub Copilot can use it. Your projects stay free of MiniMe files.

It is built for one developer directing agents on a budget plan: a strict
quality bar keeps agent-written slop from piling up cost and complexity, and
keeps a project you may later share or open-source fit to show.

**How it works.** Each skill is a Markdown procedure (`SKILL.md`, in the
[Agent Skills](https://agentskills.io) format) that your agent host loads when
a request matches it. A small Python CLI installs the skills into each host's
user folder and audits the result. Optional hooks make the most important
rules checkable instead of advisory.

**Status:** version 0.1.0, early. Used mainly on Claude Code, with lighter
use on Codex.
Expect skill wording and hook rules to keep changing between versions.

## Goals

1. **Production quality without babysitting.** Agents meet an explicit
   anti-slop bar, so you are not the one catching invented APIs, stubbed
   code, weakened tests, swallowed errors or skipped checks.
2. **Cost-appropriate execution.** Spend tokens, model tier and effort where
   they matter, never at the expense of quality.
3. **Portability.** Codex and Claude Code are verified hosts, covered by
   review fixtures, transcript audits and commit hooks. OpenCode and GitHub
   Copilot are supported hosts that install the same skills.

## What you get

- **28 skills** covering the development loop: starting and orienting in a
  project, requirements and specs, planning and replanning, choosing the next
  step, debugging, review, simplification, keeping docs in sync, commits and
  pre-publish cleanup. Every skill follows the same interaction rules: it
  argues choices instead of guessing silently, shows evidence before calling
  work done, and ends each response with a recommended next action.
- **Layered code review.** The reviewer applies general slop checks plus a
  profile for each stack the change touches (currently Python,
  TypeScript/JavaScript, Vitest, Ruby, Rails with ERB templates, and agent
  skills and instructions). It warns you when a touched stack has no profile.
- **Optional enforcement hooks**, installed for your user account:
  - a **slop-scan pre-commit hook** that blocks TODO/FIXME markers, skipped
    or focused tests, blanket lint or type suppressions and debugger calls
    in staged code;
  - an **agent commit gate** for Claude Code and Codex that stops an agent's
    `git commit` until it has loaded the commit procedure and its checks
    (a commit of only paths your repository marks with the `commit-data` git
    attribute runs just your project's own check). In
    Claude Code it also makes the agent end each MiniMe turn with a next
    action and ask choices through the choice dialog, and recommends a fresh
    session once the context grows past 300k tokens.
- **Audits** that check host installation, confirm a project carries no
  MiniMe trace, and scan your local agent transcripts for skipped steps.
  Nothing is collected or sent anywhere.

## Installation

You need Python 3.14+ (standard library only) and at least one agent host
whose user skills folder exists. If a folder is missing, create it first, for
example `mkdir -p ~/.claude/skills`:

| Host | Skills folder |
|---|---|
| Codex | `~/.codex/skills` |
| Claude Code | `~/.claude/skills` |
| OpenCode | `~/.config/opencode/skills` |
| GitHub Copilot | `~/.copilot/skills` |

Clone MiniMe once, anywhere you like, and install from that clone:

```sh
git clone https://github.com/UncleGene/MiniMe.git
cd MiniMe

scripts/minime doctor                 # show version, Python and status
scripts/minime skills install         # dry run: list what would be written
scripts/minime skills install --write # install into every host folder that exists

# Confirm each host you use
scripts/minime host-registration-audit --skills-root ~/.claude/skills
scripts/minime host-registration-audit --skills-root ~/.codex/skills
```

Then start a new agent session so the host picks up the skills. Every command
is read-only unless you pass `--write`, except `review-eval --run`, which runs
your agent host on throwaway test repositories (see the
[CLI reference](docs/cli.md)).

### Optional hooks

```sh
scripts/minime git-hook install --write     # slop-scan pre-commit hook for all repos
scripts/minime claude-hook install --write  # Claude Code commit gate
scripts/minime codex-hook install --write   # Codex commit gate
```

- `git-hook` sets git's global `core.hooksPath` and refuses to replace one
  that already points elsewhere. It runs each repository's own pre-commit hook
  after its scan. Repositories that set their own `core.hooksPath` (husky,
  pre-commit) are not covered. Exempt paths with the `-slop-scan` git
  attribute; skip one commit with `SLOP_SCAN=off` or `--no-verify`.
- Codex runs a user-level hook only after you trust it in `/hooks`.
- `uninstall --write` removes a hook again.
- A second Claude Code profile (`CLAUDE_CONFIG_DIR`): run
  `skills install --write` and `claude-hook install --write` once with the
  variable set. MiniMe records the profile, and later installs keep it
  current without the variable.

### Updating

The clone is the single source. To update, pull and reinstall the skills and
every hook you enabled, then start a new agent session:

```sh
git pull && scripts/minime skills install --write
scripts/minime git-hook install --write      # each hook only if you enabled it
scripts/minime claude-hook install --write
scripts/minime codex-hook install --write    # Codex may ask you to trust it again in /hooks
```

The installer copies the skills and hooks rather than linking them, so a pull
changes nothing until you reinstall
([why](docs/development.md#why-skills-are-copied)).

The installer writes only to user-level host folders; there is no per-project
install. In your projects, skills direct your agent to create or change
ordinary project files, such as a guide, requirements or a plan, but never
add MiniMe-specific files.

### Uninstalling

```sh
scripts/minime git-hook uninstall --write
scripts/minime claude-hook uninstall --write
scripts/minime codex-hook uninstall --write
```

There is no skill uninstall command: delete the `minime` and `minime-*`
folders from each host's skills folder (see the table above), then delete the
clone.

## Using MiniMe in a project

Talk to your agent as usual. Hosts pick skills from their descriptions, and
you can name one explicitly: "use minime-replan", `/minime-replan` in Claude
Code or `$minime-replan` in Codex. Skills work from the project's own guide
(`AGENTS.md`, `CLAUDE.md`), requirements and plan; MiniMe adds no files of its
own to the project.

### Start here: `minime`

`minime` is the entry point for development work. Start with it when a task
spans more than one step, or when you just want to know what to do next:

- "What next?" or "use minime to add CSV export".
- It classifies the request, checks changes of direction before any code,
  picks the chain of skills (spec, decisions, plan, implementation, review,
  commit) and runs the quality gate between them.
- It keeps a checklist of required steps and does not report the work done
  while any step is still open.
- **Autopilot:** if you explicitly allow continued autonomous work, for
  example by answering a recommended next step with "Go", it repeats the
  select, plan, implement, validate and commit loop without a menu after
  each commit. It stops for unsettled product, architecture, safety or
  privacy decisions, destructive or paid actions, and failures outside the
  current step. A low-risk, reversible step the plan or checkpoint already
  recorded starts without "Go".

Go to a specific skill directly only when the task clearly needs just that
skill, as in the table below.

### A first session

Open your agent in the project you want to work on (not in the MiniMe clone):

```text
you:   /minime what next?
agent: reads the guide, plan and git state, checks for unsettled decisions
       and ends with "Recommended next action: <one step>"; a low-risk step
       the plan already names it starts without asking
you:   go
agent: implements the step, runs doc sync, scope check, simplification,
       review and your project's tests, commits, and continues with the
       next step until a decision needs you
```

When the agent needs a decision it asks one question at a time, with named
options, their pros and cons and a recommendation, in the host's choice
dialog where there is one.

### Common workflows

| Situation | Start with | What happens |
|---|---|---|
| Multi-step work, or "what next?" | `minime` | Routes the request through the right skills, with checks between phases. |
| New project from an idea | `minime-project-inception` | Interviews you on purpose, users, scope and success criteria; creates the project guide, requirements and first milestone. |
| Entering an existing project cold | `minime-orient` | Reads the guide, plan, latest checkpoint and git state; returns a verified briefing and next-step options. |
| Inherited or drifted project | `minime-project-reassessment` | Judges goals, docs, design, code and tests; produces a prioritized repair plan. |
| "What should I work on next?" | `minime-implementation-step-selector` | Picks the next concrete step from the docs and repo state. |
| New feature or change of direction | `minime-course-correction-triage` | Before any code, checks the request against earlier decisions, traces its impact, questions its value and tests whether it can work. Scaled to risk: one line for a low-risk change. |
| Priorities shifted mid-project | `minime-replan` | Updates only the affected plan documents and picks the next step. |
| Bug or failing test | `minime-systematic-debugging` | Root cause first, fix second. |
| Change is ready | `minime-project-commit` | Runs doc sync, scope check, simplification, review and verification, then writes the commit. |
| Docs drifted from code | `minime-doc-sync` | Syncs docs with recent changes, checks one document, or sweeps them all. |
| Making a repo public | `minime-publish-prep` | Removes personal data, makes docs coherent, shapes the README and tidies history. |

A typical feature loop, which `minime` runs for you: triage the request, pick
the step, implement, then commit through `minime-project-commit`, which runs
the checks. Documentation-only changes that touch no requirement, decision,
acceptance or safety text get a lighter set of checks.

### All skills

**Skills you call directly:**

| Area | Skills |
|---|---|
| Entry point | `minime` |
| Start and orient | `minime-project-inception`, `minime-orient`, `minime-project-reassessment` |
| Define | `minime-requirements-manager`, `minime-project-spec` |
| Plan and route | `minime-implementation-step-selector`, `minime-replan`, `minime-course-correction-triage`, `minime-plan-review` |
| Build and fix | `minime-systematic-debugging`, `minime-code-reviewer` |
| Keep docs true | `minime-doc-sync`, `minime-design-simplifier` |
| Ship | `minime-project-commit`, `minime-publish-prep` |

**Skills other skills call.** You rarely need these by name, though each can
run on its own:

| Skill | Used for |
|---|---|
| `minime-decision-prompt` | Every question to you: named options with pros, cons and impact. |
| `minime-scope-boundary`, `minime-code-simplifier`, `minime-verification-gate` | Commit checks. |
| `minime-doc-check` | Reports docs a change made stale, without editing; runs as a cheaper subagent in Claude Code. |
| `minime-phase-quality-guard` | Plan review and phase transitions. |
| `minime-impact-analyzer` | Tracing a change across docs and code during triage and replanning. |
| `minime-project-adr`, `minime-project-milestone`, `minime-system-updater`, `minime-validation-planner` | Writing decisions, milestones, architecture and test plans. |
| `minime-context-handoff` | Handing work between sessions or agents. |

## Audits

```sh
# Is MiniMe installed and current on a host?
scripts/minime host-registration-audit --skills-root ~/.codex/skills

# Does a project carry any MiniMe trace?
scripts/minime transparent-audit --repo /path/to/project

# Did agents skip skill steps?
scripts/minime transcript-audit --since 2026-01-01
```

`transcript-audit` reads your local Claude Code and Codex transcripts and
prints counts only: projects appear as `project-N`, and no paths or message
text are shown. Its findings are heuristics; check one before acting on it.
Add `--json` to any audit for a machine-readable report.

## Known Limits

- Skills are natural-language procedures. Hooks and audits make the important
  rules checkable, but no host guarantees an agent follows every step.
- Installation checks prove the files are in place, not that a fresh host
  session found and used them.
- Review strength follows the model that runs it. With MiniMe installed,
  Claude Code runs the reviewer on Sonnet whatever your session model. Codex
  runs it on your session model: on the cheaper `gpt-6-luna`, review missed
  one or two planted defects in twenty per run, where the default model
  missed none, so a commit gate on that model can pass a defect. Even the
  cheapest ChatGPT plan with Codex includes `gpt-6.1-sol`; use it for
  MiniMe work.
- `transparent-audit` detects MiniMe references, skill names and symlinks; it
  does not detect renamed copies of skill text.
- `skills install --write`, `git-hook install|uninstall --write` and
  `claude-hook|codex-hook install|uninstall --write` are the only write
  commands, all at user level; everything else is read-only apart from
  `review-eval --run`, which uses a temporary folder. Installation
  checks every destination before writing, but there is no automated
  rollback.

## Contributing

Issues and pull requests are welcome. The [developer guide](docs/development.md)
covers the repository layout, the checks every change must pass and how to
change a skill. Agents working on MiniMe itself follow
[`AGENTS.md`](AGENTS.md).

## License

[MIT](LICENSE).

## Documentation

- [CLI reference](docs/cli.md): every command and option.
- [Troubleshooting](docs/troubleshooting.md): error codes and hook problems.
- [JSON reports](docs/reports.md): fields of each `--json` report.
- [Developer guide](docs/development.md): working on MiniMe itself.
- Project records: [requirements](docs/requirements.md),
  [architecture](docs/concepts.md), [decisions](docs/decisions.md) and
  [plan](docs/implementation-plan.md).
