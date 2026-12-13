---
name: ticket-verify
description: "Verification cycle of a ticket: draft PR, CI, deploy, 3-layer E2E, review, merge and Sentinel (full) or checklist and demo (local), then closing. Use when the build is green."
---

# ticket-verify

Follow [the workflow rules](../delegate/workflow-rules.md). Commands come from `how-to/<environment>.md`; if the runbook is missing or still holds angle-bracket placeholders, ask the human.

## When to use

The tests are green with evidence, and the ticket is to be verified, delivered or closed. Also for a Sentinel run.

## Gates

- First the health of the deploy, then the targeted test.
- The PR leaves draft only with 100% conformance, evidence in the wiki and the antagonist's `APPROVED` (or a skip or override as in the rules).
- `gh pr create` takes `--draft`. `gh pr ready` needs `status: VERIFYING` or `DONE` and the record of the ticket's `mode`, in these formats (with `workflow.enabled`, a hook reads them):
  - `full`: the last `## Round <N> — verification` section of `AUDIT.md` ends in the line `VERDICT: APPROVED`. Only with an optional antagonist, a row under `## Skips and overrides` whose "Skip or override" starts with `skip verification` or `override verification`, with its reason, does instead.
  - `local`: the last `## Delivery checklist` section of `LOGBOOK.md` has at least one item, and every item is `- [x] <criterion> — <evidence>` on one line, both parts filled.
- Merge only with peer approval. Cleanup only after `verify` is green on the updated default branch (`maestro task close`).
- Run `maestro ticket check` before the PR is made ready (`gh pr ready`) and before any phase gate: fix every `FAIL`, report every `WARN` to the human (the `LOGBOOK.md` wins over `PROGRESS.yaml`). The command checks the structure and records of the ticket (`LOGBOOK.md` only gains lines), the test lint, the files outside the `## Scope` of `OVERVIEW.md`, git and drift; it cannot force the call, so run it yourself.
- A conformance failure is a finding: set `status: IMPLEMENTING` and go back to `ticket-tdd`.

## Steps

1. Cold Start. Set `status: VERIFYING` and run `maestro ticket progress set --phase <n> --category <name> --status in-progress` for the phase under verification.
2. With `delegate`, have the executor run the verification of the ticket's `mode`.

   **`full`**
   - Tell the human, then push and open a **draft** PR (allow both in the briefing).
   - Watch CI and the review bot until green.
   - After the DEV deploy: instances run the PR's version, no new errors or regressions.
   - E2E in 3 layers, each compared with the ADR contract: **response, logs, persistence**.
   - Errors in logs unrelated to the PR go to their own section of `FINDINGS.md`.

   **`local`**
   - Delivery checklist: each acceptance criterion and ADR validation criterion, with its evidence, recorded in `LOGBOOK.md` in the format of Gates.
   - Local demonstration: request/response, logs and local database.

3. Record the evidence in `LOGBOOK.md`. Truth stays in the repository: evidence, probes and drafts go in the ticket folder, `<docs.root>/findings/{internal,external,archived}/` or `tests/`, never only in `/tmp` or the scratchpad, which hold only what may be lost; `maestro ticket check` reports a record that cites them as `WARN O1`.
4. With `delegate`, have the antagonist validate that evidence against 9 criteria you declare (for example: the 3 layers, deployed version, regressions, full evidence). Record the verdict in `AUDIT.md`; in `full`, commit and push evidence and verdict. `CHANGES_REQUIRED`: if the code is wrong, it is a conformance failure (see Gates); if only evidence is missing, gather it with a new executor briefing and validate again. `ESCALATE_TO_HUMAN`, or 3 rounds without `APPROVED` since the delivery's last approved round: the human. Antagonist skipped (optional only, see the rules): the human's approval closes this gate; record the skip.
   `FAIL` only for an unmet contract item or a reproduced critical finding; `WARN` is a suggestion that blocks nothing and the human decides whether to treat it. `APPROVED` with no `FAIL`.
5. `full` only: run `maestro ticket check` (see Gates), then, with nothing uncommitted or unpushed, take the PR out of draft. Record every review comment, reply, change and decision, with the why, in `QUESTIONS.md` and `LOGBOOK.md`; commit and push after each review round. After peer approval, and with nothing unpushed, merge (ask the human who merges). STG/PROD deploy happens only after the merge. Then create the records branch and its worktree (workflow rules) and schedule the Sentinel there.
6. After the merge, run `maestro task close --branch <branch> --worktree <path>` in the primary repository and state each `OK` or `FAIL` step to the human. Cleanup (worktree, local branch, stale registration) happens only after `verify` is green on the updated default branch. If `verify` fails there, find out whether this branch or something else caused it, open an issue that records the origin and the priority, and run the command again only after it is recorded. Before running it, list the ignored paths in the worktree (`git status --ignored --short`) and name with `--allow-ignored <path>` only disposable build artifacts (`node_modules`, `dist`, caches); never a `.env` or anything that may hold truth or secrets without asking the human. If `close` refuses an ignored path anyway, read the command it prints, check every path is disposable, retry with it, and in both cases write one line in `LOGBOOK.md`: `task close refused ignored path <path>, retried with --allow-ignored <path>, reason: <why disposable>` (or the proactive form). Never work around the refusal by hand (no manual `rm`, no manual worktree removal) and never skip recording it.
7. Close the ticket (`full`: only after the merge; with `workflow.ticket.split_prs` `true`, after the last PR). When a phase closes, run `maestro ticket progress set --phase <n> --category <name> --status done` (a cache of `LOGBOOK.md`; write the LOGBOOK entry first). Show the human one consolidated comment (implementation, findings, evidence, results) and get approval before posting it or moving the ticket to Done; with no tracker access, hand them the text. Then set `status: DONE`. In `full`, these records go to the records branch.

### Sentinel (`full` only)

No daemon: a scheduled run every **15 minutes** after the merge, looking in STG/PROD for anomalies tied to the merge. **Each run is a new session**, so use a Claude Code scheduled task; `/loop` repeats inside one session, so use it only if each iteration starts a fresh one. Ask the human when it stops. The scheduled prompt must stand alone:

```text
Sentinel run for <ticket-id>, merge <commit>. Worktree on branch chore/<ticket-id>-records: <absolute path>.
Do the Cold Start on <docs-root>/tickets/<ticket-id>/. Using how-to/<environment>.md, read STG/PROD health and logs
since the last run. Change nothing in STG/PROD or in the code. Never print secrets. Append the result to LOGBOOK.md; record any
anomaly in FINDINGS.md and tell the human. Commit these records on that branch; do not push.
```

## Exit criterion

100% conformance recorded; verdict `APPROVED` (or skip/override) in `AUDIT.md`; ticket closed with the consolidated comment and `status: DONE`.

## End

Close with the Wayfinder block, then the next-session prompt (format in the workflow rules): write the prompt between the markers of `NEXT-SESSION.md`, run `maestro ticket status`, paste its output and add only the decision text.
