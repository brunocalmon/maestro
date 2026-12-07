---
name: ticket-init
description: "Start or resume a ticket: worktree and branch, ticket wiki, execution mode, Cold Start and grilling. Use when the human brings a ticket to work on."
---

# ticket-init

Follow [the workflow rules](../delegate/workflow-rules.md).

## When to use

A ticket (id) is about to be worked on, new or already started.

## Gates

- Nothing is changed on `main`; fast-forwarding it to `origin/main` is the only update allowed.
- No code in this skill.
- No delegation before the orchestration plan is approved (`delegate`).

## Steps

1. Get the ticket id. If `docs/<ticket-id>/` already exists (in its worktree or branch), the task exists: do the Cold Start, reuse the worktree and branch, copy nothing, keep the recorded mode and status, and go to step 6.
2. Check that local `main` equals `origin/main`:

   ```bash
   git fetch origin main
   git rev-list --left-right --count main...origin/main   # must print 0 0
   ```

   If it is only behind, fast-forward first: `git merge --ff-only origin/main` in the worktree that has `main` checked out, or `git fetch . origin/main:main` if none has. Check again. If it is ahead, has diverged, or the check or fast-forward fails, **stop** and tell the human.
3. Create one worktree and branch for this ticket, in a directory outside the repository that the human agrees to: `git worktree add <path> -b feat/<ticket-id> main`.
4. In the worktree, copy `docs/_template/` to `docs/<ticket-id>/`. If the template is missing, stop and ask the human to run `maestro setup`.
   - Do **not** copy `adr/0001-decision-template.md`: it is the ADR format, not a decision of this ticket.
   - In the copied `adr/000-index.md`, point the format link to `../../_template/adr/0001-decision-template.md`, drop the mention of a format file in this folder and remove the placeholder row.
5. Ask the human for the mode, `full` (remote CI/CD and deploy) or `local` (validation in a local container). Record it in `INDEX.md` (`mode` and `MODE`). A new ticket stays `status: DRAFT`.
6. Open the grilling (the `grilling` skill) about requirements, edge cases, contracts and acceptance criteria. Ask the ticket type and gather its sources:

   | Type | Extra sources |
   |---|---|
   | New task | PRD, RFC, open tickets that may overlap |
   | Spillover | Original ticket, previous wiki, what was left pending |
   | Bugfix | Error logs, affected data, ticket that introduced the bug |
   | Sequence | Previous tickets of the chain and their ADRs |

7. For reading code, logs and the dev/stg database, use `delegate`.
8. Record the answers in `QUESTIONS.md` and `REFERENCES.md`, and the worktree path, commands and results in `LOGBOOK.md`.

## Exit criterion

The worktree, branch and `docs/<ticket-id>/` exist, the mode is recorded and no blocking gap remains.

## End

Close with the Wayfinder block, then the next-session prompt (format in the workflow rules). Usual next skill: `ticket-analyze`.
