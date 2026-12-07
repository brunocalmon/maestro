---
name: ticket-verify
description: "Verification cycle of a ticket: draft PR, CI, deploy, 3-layer E2E, review, merge and Sentinel (full) or checklist and demo (local), then closing. Use when the build is green."
---

# ticket-verify

Follow [the workflow rules](../delegate/workflow-rules.md). Commands come from `how-to/<environment>.md`; if the runbook is missing, ask the human.

## When to use

The tests are green with evidence, and the ticket is to be verified, delivered or closed. Also for a Sentinel run.

## Gates

- First the health of the deploy, then the targeted test.
- The PR leaves draft only with 100% conformance and evidence in the wiki.
- Merge only with peer approval.
- A conformance failure is a finding and goes back to `ticket-tdd`.

## Steps

1. Cold Start. Set `status: VERIFYING`.
2. With `delegate`, have the executor run the verification of the ticket's `mode`.

   **`full`**
   - Open a **draft** PR.
   - Watch CI and the review bot until green.
   - After the DEV deploy: instances run the PR's version, no new errors or regressions.
   - E2E in 3 layers, each compared with the ADR contract: **response, logs, persistence**.
   - Errors in logs unrelated to the PR go to their own section of `FINDINGS.md`.

   **`local`**
   - Delivery checklist: each acceptance criterion and ADR validation criterion, with its evidence.
   - Local demonstration: request/response, logs and local database.

3. With `delegate`, have the antagonist validate the evidence against 9 criteria you declare (for example: the 3 layers, deployed version, regressions, full evidence). Record the verdict in `AUDIT.md`; at most 3 rounds, then the human.
4. Record the evidence in `LOGBOOK.md`.
5. `full` only: take the PR out of draft. Record every review comment, reply, change and decision, with the why, in `QUESTIONS.md` and `LOGBOOK.md`. After peer approval, merge (ask the human who merges). STG/PROD deploy happens only after the merge. Then schedule the Sentinel.
6. Close the ticket: post one consolidated comment (implementation, findings, evidence, results), move the ticket to Done in the tracker and set `status: DONE`.

### Sentinel (`full` only)

No daemon: a scheduled run every **15 minutes** after the merge, looking in STG/PROD for anomalies tied to the merge. **Each run is a new session**, so use a Claude Code scheduled task; `/loop` repeats inside one session, so use it only if each iteration starts a fresh one. Ask the human when it stops. The scheduled prompt must stand alone:

```text
Sentinel run for <ticket-id>, merge <commit>. Worktree or checkout: <absolute path>.
Do the Cold Start on docs/<ticket-id>/. Using how-to/<environment>.md, read STG/PROD health and logs
since the last run. Change nothing in STG/PROD or in the code. Never print secrets. Append the result to LOGBOOK.md; record any
anomaly in FINDINGS.md and tell the human.
```

## Exit criterion

100% conformance recorded; ticket closed with the consolidated comment and `status: DONE`.

## End

Close with the Wayfinder block, then the next-session prompt (format in the workflow rules).
