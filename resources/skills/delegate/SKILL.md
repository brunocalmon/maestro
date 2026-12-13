---
name: delegate
description: "Hand one task of a ticket to the executor or the antagonist, with an approved orchestration plan, a self-sufficient briefing and a clean session. Use for every delegation."
---

# delegate

Follow [the workflow rules](workflow-rules.md).

## When to use

Any work of a ticket goes to the `executor` or the `antagonist`.

## Gates

- **No briefing before the human approves the orchestration plan.**
- One new session per delegation: never resume, continue or message an earlier agent.
- Executor and antagonist are independent: they never talk, and a briefing does not mention the other or its reasoning.
- At most 3 rounds per delivery since its last approved round, then the human.

## Steps

1. Cold Start, if not done in this session.
2. Check `## Orchestration plan` in `<docs-root>/tickets/<ticket-id>/AUDIT.md`. If there is no approval, present the escalation table and wait:

   | Agent | Task | Stipulated context | Chosen model | Recommended model | Justification |
   |---|---|---|---|---|---|

   Choose the cheapest model that can handle the task (usually `haiku` or `sonnet`); a larger one only when the human explicitly asks. Record the approved table in `AUDIT.md` with date and decision. One approval per task; ask again only if model or cost changes.
3. Copy `<docs-root>/tickets/_template/delegations/briefing.md` to `<docs-root>/tickets/<ticket-id>/delegations/NNN-<role>-brief.md` (`NNN` sequential per ticket) and fill its 7 sections in order: Role, Task, Acceptance criteria, Context, Constraints, Verification, Expected output.
   - The briefing is all the agent knows: include the applicable workflow rules (scope, secrets, ADR format, documentation conventions).
   - `Constraints` states which outward actions are allowed (push, PR, merge, deploy, shared data, tracker); none unless listed.
   - Temporary files: in a briefing for the executor or the antagonist, every clone, log and probe goes to the directory printed by `maestro task tmp new --branch <branch>` (the tool computes the task label, so `maestro task close` cleans it; never build the label by hand; `--label <name>` is for directories `close` must not remove), never to `mktemp -d`; the briefing tells the agent to run that command and use its last line.
   - Truth stays in the repository: the briefing tells the agent that decisions, drafts, evidence and probes that justify a verdict go in the ticket folder, `<docs.root>/findings/{internal,external,archived}/` or `tests/`, never only in `/tmp` or the scratchpad, which hold only what may be lost (logs, clones, command output). `maestro ticket check` reports a record that cites them as `WARN O1`.
   - Antagonist: `Context` points only to the artifact; `Acceptance criteria` holds the 9 criteria and the contract, unchanged in every round (`FAIL` only for an unmet contract item or a reproduced critical finding; a `WARN` blocks nothing); `Verification` only has commands that do not modify the repository.
4. Open a new session of a subagent that fills that role, with the approved model and give it the briefing.
5. Write what it returned to `NNN-<role>-result.md`. For a verdict, also add `## Round N — <delivery>` to `AUDIT.md` (analysis, implementation or verification): numbers run on across the ticket, and the 3-round limit counts per delivery, since its last approved round. The words after the dash name the delivery, up to a `:` or a `(`: write them the same in every round of it, since `ticket check` counts the rounds and reads the last verdict by that name.
   After the result is recorded, the maestro runs `maestro task tmp clean`: the tool removes only what is inside the project's temporary root.
6. Record the delegation in `LOGBOOK.md`, with its `Records:` line (the brief and result files, and any other document produced); record what it reported out of scope in `FINDINGS.md`. A finding marked "new ticket: yes" cites its `issues/` file (`maestro docs new issue <slug> --ticket <ticket-id>`) or the tracker number.

## Exit criterion

Brief and result are in `delegations/`, and `AUDIT.md` holds the approved plan (and the verdict, if any).

## End

Return to the calling skill. If the session ends here, close with the Wayfinder block, then the next-session prompt (format in the workflow rules; `maestro ticket status` prints both).
