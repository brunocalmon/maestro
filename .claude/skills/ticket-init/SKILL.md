---
name: ticket-init
description: "Start or resume a ticket: worktree and branch, ticket wiki, execution mode, Cold Start and grilling. Use when the human brings a ticket to work on."
---

# ticket-init

Follow [the workflow rules](../delegate/workflow-rules.md).

## When to use

A ticket (id) is about to be worked on, new or already started.

## Gates

- Nothing is changed on the default branch; fast-forwarding it to its remote counterpart is the only update allowed.
- No code in this skill.
- No delegation before the orchestration plan is approved (`delegate`).

## Steps

1. Get the ticket id; if it does not match `workflow.ticket.pattern` (default in the rules), confirm it with the human. If `<docs-root>/tickets/<ticket-id>/` (`workflow.docs.root`, default `docs`) already exists (in its worktree or branch), the task exists: do the Cold Start, reuse the worktree and branch, copy nothing, keep the recorded mode and status, and go to step 8. On resume, run `maestro ticket check` in the worktree and report each `WARN`; a `FAIL` that says `PROGRESS.yaml` or `NEXT-SESSION.md` is missing means the ticket predates the tool: tell the human.
2. Find the repository's default branch (`<default>`) and, when there is a remote, check that the local one equals it. With no remote, ask the human which branch is the default and skip the check.

   ```bash
   git remote                                            # <remote>; if several and unclear, ask
   git symbolic-ref --short refs/remotes/<remote>/HEAD   # <remote>/<default>; if unset: git remote set-head <remote> --auto
   git fetch <remote> <default>
   git rev-list --left-right --count <default>...<remote>/<default>   # must print 0 0
   ```

   If it is only behind, fast-forward first: `git merge --ff-only <remote>/<default>` in the worktree that has `<default>` checked out, or `git fetch . <remote>/<default>:<default>` if none has. Check again. If it is ahead, has diverged, or the check or fast-forward fails, **stop** and tell the human.
3. Check that the kit is tracked on the default branch: `git ls-tree -r --name-only <default> -- <docs-root>/tickets/_template how-to .claude/skills .claude/agents .claude/settings.json .maestro/config.yaml .maestro/hooks CLAUDE.md AGENTS.md` must list something for each of these paths, including the workflow skills and agents. Require nothing else under `.maestro/` (it holds local state). If not, **stop**: the human either commits them, or chooses to run `maestro setup` inside the new worktree right after step 4.
4. Create one worktree and branch for this ticket, in a directory outside the repository that the human agrees to, with `maestro task open --branch <branch-prefix><ticket-id> --worktree <path>` (`workflow.ticket.branch_prefix`, default `feat/`), run in the primary repository. It checks the default branch, equals its remote, is clean and passes `verify` before it creates anything; state each `OK` or `FAIL` step to the human and stop at a `FAIL`. It replaces the manual check of step 2 and the `git worktree add`.
5. Ask the human for the mode (step 7), then, in the worktree, run `maestro ticket init --ticket <ticket-id> --mode <mode>`. It copies `<docs-root>/tickets/_template/` to `<docs-root>/tickets/<ticket-id>/` without `adr/0001-decision-template.md`, sets `ticket`, `mode`, `status: DRAFT` and `updated` in `INDEX.md`, and creates `PROGRESS.yaml` and `NEXT-SESSION.md`. State each `OK` or `FAIL` to the human and stop at a `FAIL` (a missing template means: ask the human to run `maestro setup`). It never overwrites an existing ticket folder. When resuming a ticket whose folder already exists but has no `PROGRESS.yaml` (it predates the tool), run `maestro ticket init --ticket <ticket-id> --adopt` instead: it reads the mode from `INDEX.md`, creates only the missing `PROGRESS.yaml` and `NEXT-SESSION.md`, and changes nothing else. Fill the placeholders of `INDEX.md` yourself; do not edit `PROGRESS.yaml` by hand.
6. Tell the human the new worktree has no `.env`. Check that it is ignored (`git check-ignore -q .env` exits 0); if not, tell them. Never read it.
7. The mode is `full` (remote CI/CD and deploy) or `local` (validation in a local container); offer `workflow.mode` (default `local`) as the default and let the human decide. `ticket init` records it in `INDEX.md` (`mode`); also fill the `MODE` line in the body. A new ticket stays `status: DRAFT`.
8. Open the grilling (read and follow `.claude/skills/grilling/SKILL.md`; if absent, tell the human and ask one question at a time) about requirements, edge cases, contracts and acceptance criteria. Ask the ticket type and gather its sources:

   | Type | Extra sources |
   |---|---|
   | New task | PRD, RFC, open tickets that may overlap |
   | Spillover | Original ticket, previous wiki, what was left pending |
   | Bugfix | Error logs, affected data, ticket that introduced the bug |
   | Sequence | Previous tickets of the chain and their ADRs |

   For a **new task**, before any further step of this skill: set `type: new-task` in the front matter of `INDEX.md` and link its PRD there (`[PRD](../../prds/<slug>.md)`). With no PRD yet, create it with `maestro docs new prd <slug> --ticket <ticket-id>` and write it with the human. Any other type keeps `type: other`.

   At the end of the grilling, when the session explored options, record them in a brainstorm: `maestro docs new brainstorm <slug> --ticket <ticket-id>`. A conversation with a decision that becomes no ADR is a discussion (`maestro docs new discussion <slug> --ticket <ticket-id>`).
9. For reading code, logs and the dev/stg database, use `delegate`.
10. Record the answers in `QUESTIONS.md` and `REFERENCES.md`, and the worktree path, commands and results in `LOGBOOK.md`, with its `Records:` line (the PRD, brainstorm or discussion created, or `none: <reason>`).

## Exit criterion

The worktree, branch and `<docs-root>/tickets/<ticket-id>/` exist, the mode is recorded and no blocking gap remains.

## End

Close with the Wayfinder block, then the next-session prompt (format in the workflow rules). Usual next skill: `ticket-analyze`.
