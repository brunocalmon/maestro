# Workflow rules

Shared by `ticket-init`, `ticket-analyze`, `ticket-tdd`, `ticket-verify` and `delegate`. The Maestro conducts all five; it is the only one that talks to the human.

## Always

- **Cold Start first.** Before acting on an existing task, read in this order: `INDEX.md`, `LOGBOOK.md`, `adr/000-index.md` and the active ADRs, `FINDINGS.md`, `AUDIT.md`, `delegations/` (all under `docs/<ticket-id>/`).
- **Nothing outside the scope.** Never fix, refactor or improve it: record it in `FINDINGS.md` and classify it. A `BLOCKER` stops the work: record it in `FINDINGS.md` and `LOGBOOK.md`, set `status: BLOCKED`, tell the human and wait.
- **No step closes without updating the wiki.** What is not documented did not happen. `LOGBOOK.md` is append-only.
- **Never display secrets.** They live in `.env` or `.zshrc`; write `${VAR}` in commands and never read or print a value, in the terminal or in the wiki.
- **Records belong to the Maestro:** `delegations/`, `AUDIT.md`, `LOGBOOK.md` and the `status` and `updated` fields of `INDEX.md`.
- **Gates are binary.** Never advance on "looks ok".

## Documentation conventions

- Wiki style: `INDEX.md` links and describes every page (a page outside it does not exist); one concern per page; no noise.
- Reading order: context and problem, requirements, contracts, design, details, decisions, gaps.
- SVG in a separate `visuals/` file for design and the big picture; short inline Mermaid for processes, sequences and decisions.
- Evidence in full: decisions in ADRs, findings in `FINDINGS.md`, actions in `LOGBOOK.md`.
- Language: the repository's, as set in `.maestro/config.yaml`.

## ADR format

This format prevails over the one in the `domain-modeling` skill.

- One decision per file, `docs/adr/NNNN-<slug>.md`, one number series for the whole project. `docs/<ticket-id>/adr/` holds only `000-index.md`, which links the ticket's ADRs.
- Status: `PROPOSED | ACCEPTED | REJECTED | SUPERSEDED`.
- Six fields (format file: `docs/_template/adr/0001-decision-template.md`): Context; Options evaluated; Decision (one verifiable sentence); Consequences / trade-offs; Validation criteria; Contracts and payloads (complete and real, or `Not applicable` with the reason).

## Antagonist

- **Mandatory by default.** Only a project that made it optional in `.maestro/config.yaml` may skip it (that setting does not exist yet, so today it is mandatory).
- Read-only. It reads only the artifact and the criteria, never `delegations/NNN-executor-*` or `AUDIT.md`.
- It returns `PASS | WARN | FAIL` with evidence for each of 9 criteria, then `VERDICT: APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN`. `APPROVED` only with 9 x `PASS`.
- The Maestro records every verdict in `AUDIT.md` (one `## Round N` section) and decides. At most 3 rounds, then `ESCALATE_TO_HUMAN`.
- A mandatory verdict cannot be overridden.
- **Only when optional:** it runs on risk, ambiguity or the human's request. If skipped, human approval alone closes the gate. The human may also override any verdict. Record each skip or override, with its reason, under "Skips and overrides" in `AUDIT.md`.

## Closing a session or a phase

End your answer with these two, in this order.

1. The Wayfinder block:

```markdown
## Wayfinder
**State:** <current checkpoint in 1-2 sentences>
**Gaps / risks:** <what is missing, what can go wrong, dependencies>
**Next steps:**
1. <concrete step> [Recommended]
2. <concrete step>
3. <concrete step (optional)>
```

2. The next-session prompt, which a fresh session can run without this chat:

```text
Ticket: <ticket-id>
Worktree: <absolute path>
State: <status, mode and where the work stopped>
Read first: <Cold Start files under docs/<ticket-id>/, plus any other file needed>
Next action: <the recommended step, naming the skill to use>
```
